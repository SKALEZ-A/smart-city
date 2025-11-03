import { Request, Response, NextFunction } from 'express';
import { Prediction, IPrediction } from '../models/Prediction';
import { Intersection } from '../models/Intersection';
import { AuthenticatedRequest } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';
import { generateTrafficPrediction } from '../ai/predictionEngine';
import { publishToKafka } from '../services/kafkaService';
import { cacheGet, cacheSet, cacheDelete } from '../services/cacheService';
import logger from '../utils/logger';

export const getPredictions = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const {
    intersectionId,
    type,
    status = 'completed',
    limit = 50,
    offset = 0
  } = req.query;

  const query: any = { status };

  if (intersectionId) query.intersectionId = intersectionId;
  if (type) query.predictionType = type;

  const predictions = await Prediction.find(query)
    .sort({ timestamp: -1 })
    .limit(parseInt(limit as string))
    .skip(parseInt(offset as string))
    .populate('intersectionId', 'name location');

  const total = await Prediction.countDocuments(query);

  res.json({
    success: true,
    data: predictions,
    pagination: {
      total,
      limit: parseInt(limit as string),
      offset: parseInt(offset as string),
      hasMore: (parseInt(offset as string) + parseInt(limit as string)) < total
    }
  });
});

export const getPredictionById = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const prediction = await Prediction.findById(id)
    .populate('intersectionId', 'name location');

  if (!prediction) {
    return res.status(404).json({
      success: false,
      message: 'Prediction not found',
      code: 'PREDICTION_NOT_FOUND'
    });
  }

  res.json({
    success: true,
    data: prediction
  });
});

export const getPredictionsByIntersection = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;
  const { type, hours = 24, status = 'completed' } = req.query;

  // Verify intersection exists
  const intersection = await Intersection.findById(intersectionId);
  if (!intersection) {
    return res.status(404).json({
      success: false,
      message: 'Intersection not found',
      code: 'INTERSECTION_NOT_FOUND'
    });
  }

  const query: any = {
    intersectionId,
    status,
    timestamp: {
      $gte: new Date(Date.now() - parseInt(hours as string) * 60 * 60 * 1000)
    }
  };

  if (type) query.predictionType = type;

  const predictions = await Prediction.find(query)
    .sort({ timestamp: -1 })
    .populate('intersectionId', 'name location');

  res.json({
    success: true,
    data: {
      intersection: {
        id: intersection._id,
        name: intersection.name,
        location: intersection.location
      },
      predictions,
      count: predictions.length
    }
  });
});

export const createPrediction = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const {
    intersectionId,
    predictionType,
    predictionHorizon,
    includeWeather = true,
    includeEvents = true
  } = req.body;

  // Verify intersection exists
  const intersection = await Intersection.findById(intersectionId);
  if (!intersection) {
    return res.status(404).json({
      success: false,
      message: 'Intersection not found',
      code: 'INTERSECTION_NOT_FOUND'
    });
  }

  // Create prediction record with pending status
  const prediction = new Prediction({
    intersectionId,
    predictionType,
    predictionHorizon,
    timestamp: new Date(Date.now() + predictionHorizon * 60 * 1000), // Future timestamp
    status: 'pending',
    metadata: {
      generatedBy: req.user?.id || 'system',
      generationTime: 0,
      dataSources: ['traffic_data', 'weather_data'],
      quality: 0,
      version: '1.0.0'
    }
  });

  await prediction.save();

  // Start async prediction generation
  generatePredictionAsync(prediction._id.toString(), {
    intersectionId,
    predictionType,
    predictionHorizon,
    includeWeather,
    includeEvents
  });

  logger.info(`Prediction creation started for intersection ${intersectionId}, type: ${predictionType}`);

  res.status(201).json({
    success: true,
    message: 'Prediction generation started',
    data: prediction
  });
});

export const generatePredictionAsync = async (predictionId: string, params: any) => {
  try {
    const startTime = Date.now();

    // Generate prediction using AI engine
    const predictionResult = await generateTrafficPrediction(params);

    const endTime = Date.now();
    const generationTime = endTime - startTime;

    // Update prediction with results
    const prediction = await Prediction.findById(predictionId);
    if (!prediction) {
      logger.error(`Prediction ${predictionId} not found for update`);
      return;
    }

    prediction.predictedValue = predictionResult.predictedValue;
    prediction.confidence = predictionResult.confidence;
    prediction.factors = predictionResult.factors;
    prediction.model = predictionResult.model;
    prediction.inputData = predictionResult.inputData;
    prediction.metadata.processingTime = generationTime;
    prediction.metadata.dataQuality = predictionResult.dataQuality;
    prediction.metadata.confidenceInterval = predictionResult.confidenceInterval;
    prediction.metadata.featureImportance = predictionResult.featureImportance;
    prediction.status = 'completed';

    await prediction.save();

    // Publish to Kafka for real-time updates
    await publishToKafka('predictions', {
      type: 'prediction_completed',
      predictionId,
      intersectionId: params.intersectionId,
      predictionType: params.predictionType,
      predictedValue: predictionResult.predictedValue,
      confidence: predictionResult.confidence
    });

    // Clear related caches
    await cacheDelete(`predictions:intersection:${params.intersectionId}:*`);

    logger.info(`Prediction ${predictionId} completed successfully`);

  } catch (error) {
    logger.error(`Prediction generation failed for ${predictionId}:`, error);

    // Update prediction with error status
    await Prediction.findByIdAndUpdate(predictionId, {
      status: 'failed',
      error: error.message
    });
  }
};

export const validatePrediction = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { actualValue } = req.body;

  const prediction = await Prediction.findById(id);
  if (!prediction) {
    return res.status(404).json({
      success: false,
      message: 'Prediction not found',
      code: 'PREDICTION_NOT_FOUND'
    });
  }

  if (prediction.status !== 'completed') {
    return res.status(400).json({
      success: false,
      message: 'Prediction is not completed yet',
      code: 'PREDICTION_NOT_READY'
    });
  }

  // Validate prediction with actual value
  prediction.validatePrediction(actualValue);
  await prediction.save();

  // Publish validation result
  await publishToKafka('predictions', {
    type: 'prediction_validated',
    predictionId: id,
    actualValue,
    accuracy: prediction.accuracy
  });

  logger.info(`Prediction ${id} validated with accuracy: ${prediction.accuracy}%`);

  res.json({
    success: true,
    message: 'Prediction validated successfully',
    data: {
      predictionId: id,
      predictedValue: prediction.predictedValue,
      actualValue,
      accuracy: prediction.accuracy,
      validationTimestamp: new Date()
    }
  });
});

export const getPredictionAccuracy = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;
  const { type, days = 30 } = req.query;

  const accuracy = await Prediction.getAverageAccuracy(
    intersectionId,
    type as string,
    parseInt(days as string)
  );

  if (accuracy.length === 0) {
    return res.json({
      success: true,
      data: {
        averageAccuracy: 0,
        totalPredictions: 0,
        message: 'No validated predictions found for the specified period'
      }
    });
  }

  res.json({
    success: true,
    data: accuracy[0]
  });
});

export const getModelPerformance = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { modelName } = req.params;
  const { days = 30 } = req.query;

  const performance = await Prediction.getModelPerformance(
    modelName,
    parseInt(days as string)
  );

  res.json({
    success: true,
    data: performance,
    modelName,
    period: `${days} days`
  });
});

export const getPredictionTrends = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;
  const { type, days = 7 } = req.query;

  const startDate = new Date(Date.now() - parseInt(days as string) * 24 * 60 * 60 * 1000);

  const trends = await Prediction.aggregate([
    {
      $match: {
        intersectionId,
        status: 'validated',
        createdAt: { $gte: startDate },
        ...(type && { predictionType: type })
      }
    },
    {
      $group: {
        _id: {
          date: {
            $dateToString: {
              format: '%Y-%m-%d',
              date: '$createdAt'
            }
          },
          type: '$predictionType'
        },
        averageAccuracy: { $avg: '$accuracy' },
        averageConfidence: { $avg: '$confidence' },
        count: { $sum: 1 }
      }
    },
    {
      $sort: { '_id.date': 1, '_id.type': 1 }
    }
  ]);

  res.json({
    success: true,
    data: trends,
    intersectionId,
    period: `${days} days`
  });
});

export const findAnomalousPredictions = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;
  const { threshold = 50 } = req.query;

  const anomalies = await Prediction.findAnomalousPredictions(
    intersectionId,
    parseInt(threshold as string)
  );

  // Group anomalies by type
  const anomaliesByType = anomalies.reduce((acc, anomaly) => {
    const type = anomaly.predictionType;
    if (!acc[type]) acc[type] = [];
    acc[type].push(anomaly);
    return acc;
  }, {} as Record<string, any[]>);

  res.json({
    success: true,
    data: {
      anomalies,
      anomaliesByType,
      totalAnomalies: anomalies.length,
      threshold: parseInt(threshold as string)
    }
  });
});

export const getRealtimePredictions = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { intersectionId } = req.params;

  // Get latest predictions for the intersection
  const latestPredictions = await Prediction.find({
    intersectionId,
    status: 'completed',
    timestamp: {
      $gte: new Date(Date.now() - 60 * 60 * 1000) // Last hour
    }
  })
  .sort({ timestamp: -1 })
  .limit(5)
  .populate('intersectionId', 'name location');

  // Calculate prediction health score
  let healthScore = 100;
  if (latestPredictions.length === 0) {
    healthScore = 0;
  } else {
    const avgConfidence = latestPredictions.reduce((sum, p) => sum + p.confidence, 0) / latestPredictions.length;
    healthScore = Math.min(100, avgConfidence);
  }

  res.json({
    success: true,
    data: {
      intersectionId,
      predictions: latestPredictions,
      healthScore,
      predictionCount: latestPredictions.length,
      lastUpdated: latestPredictions[0]?.createdAt || null
    }
  });
});

export const bulkCreatePredictions = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { predictions } = req.body;

  if (!Array.isArray(predictions) || predictions.length === 0) {
    return res.status(400).json({
      success: false,
      message: 'Predictions array is required',
      code: 'INVALID_REQUEST'
    });
  }

  if (predictions.length > 50) {
    return res.status(400).json({
      success: false,
      message: 'Maximum 50 predictions can be created at once',
      code: 'TOO_MANY_PREDICTIONS'
    });
  }

  const createdPredictions = [];
  const errors = [];

  for (const predictionData of predictions) {
    try {
      // Verify intersection exists
      const intersection = await Intersection.findById(predictionData.intersectionId);
      if (!intersection) {
        errors.push({
          intersectionId: predictionData.intersectionId,
          error: 'Intersection not found'
        });
        continue;
      }

      const prediction = new Prediction({
        ...predictionData,
        status: 'pending',
        metadata: {
          generatedBy: req.user?.id || 'system',
          generationTime: 0,
          dataSources: ['traffic_data'],
          quality: 0,
          version: '1.0.0',
          ...predictionData.metadata
        }
      });

      await prediction.save();
      createdPredictions.push(prediction);

      // Start async prediction generation
      generatePredictionAsync(prediction._id.toString(), predictionData);

    } catch (error) {
      errors.push({
        intersectionId: predictionData.intersectionId,
        error: error.message
      });
    }
  }

  res.status(201).json({
    success: true,
    message: `Created ${createdPredictions.length} predictions, ${errors.length} failed`,
    data: {
      created: createdPredictions,
      errors,
      summary: {
        successful: createdPredictions.length,
        failed: errors.length
      }
    }
  });
});

export const deletePrediction = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  const prediction = await Prediction.findByIdAndDelete(id);

  if (!prediction) {
    return res.status(404).json({
      success: false,
      message: 'Prediction not found',
      code: 'PREDICTION_NOT_FOUND'
    });
  }

  // Clear related caches
  await cacheDelete(`predictions:intersection:${prediction.intersectionId}:*`);

  logger.info(`Prediction ${id} deleted by user ${req.user?.email}`);

  res.json({
    success: true,
    message: 'Prediction deleted successfully'
  });
});

export const getPredictionStatistics = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { startDate, endDate } = req.query;

  const dateFilter = {};
  if (startDate && endDate) {
    dateFilter['createdAt'] = {
      $gte: new Date(startDate as string),
      $lte: new Date(endDate as string)
    };
  }

  const stats = await Prediction.aggregate([
    { $match: { ...dateFilter } },
    {
      $group: {
        _id: null,
        totalPredictions: { $sum: 1 },
        completedPredictions: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        validatedPredictions: {
          $sum: { $cond: [{ $eq: ['$status', 'validated'] }, 1, 0] }
        },
        failedPredictions: {
          $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
        },
        averageAccuracy: { $avg: '$accuracy' },
        averageConfidence: { $avg: '$confidence' },
        averageProcessingTime: { $avg: '$metadata.processingTime' },
        byType: {
          $push: '$predictionType'
        },
        byModel: {
          $push: '$model.name'
        }
      }
    },
    {
      $project: {
        totalPredictions: 1,
        completedPredictions: 1,
        validatedPredictions: 1,
        failedPredictions: 1,
        completionRate: {
          $multiply: [{ $divide: ['$completedPredictions', '$totalPredictions'] }, 100]
        },
        validationRate: {
          $multiply: [{ $divide: ['$validatedPredictions', '$totalPredictions'] }, 100]
        },
        averageAccuracy: { $round: ['$averageAccuracy', 2] },
        averageConfidence: { $round: ['$averageConfidence', 2] },
        averageProcessingTime: { $round: ['$averageProcessingTime', 2] },
        typeBreakdown: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: '$byType' },
              as: 'type',
              in: {
                k: '$$type',
                v: {
                  $size: {
                    $filter: {
                      input: '$byType',
                      cond: { $eq: ['$$this', '$$type'] }
                    }
                  }
                }
              }
            }
          }
        },
        modelBreakdown: {
          $arrayToObject: {
            $map: {
              input: { $setUnion: '$byModel' },
              as: 'model',
              in: {
                k: '$$model',
                v: {
                  $size: {
                    $filter: {
                      input: '$byModel',
                      cond: { $eq: ['$$this', '$$model'] }
                    }
                  }
                }
              }
            }
          }
        }
      }
    }
  ]);

  res.json({
    success: true,
    data: stats[0] || {
      totalPredictions: 0,
      completedPredictions: 0,
      validatedPredictions: 0,
      failedPredictions: 0,
      completionRate: 0,
      validationRate: 0,
      averageAccuracy: 0,
      averageConfidence: 0,
      averageProcessingTime: 0
    }
  });
});

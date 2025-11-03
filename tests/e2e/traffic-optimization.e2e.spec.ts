import { test, expect, Page } from '@playwright/test';
import { APIHelper } from '../helpers/api-helper';
import { DatabaseHelper } from '../helpers/database-helper';
import { WebSocketHelper } from '../helpers/websocket-helper';

test.describe('Traffic Optimization E2E Tests', () => {
  let apiHelper: APIHelper;
  let dbHelper: DatabaseHelper;
  let wsHelper: WebSocketHelper;
  let testIntersectionId: string;
  let testUserToken: string;

  test.beforeAll(async () => {
    // Initialize test helpers
    apiHelper = new APIHelper();
    dbHelper = new DatabaseHelper();
    wsHelper = new WebSocketHelper();

    // Setup test data
    testIntersectionId = await dbHelper.createTestIntersection({
      name: 'E2E Test Intersection',
      latitude: 40.7128,
      longitude: -74.0060,
      trafficLightCount: 4,
      cameraCount: 2,
      sensorCount: 3
    });

    testUserToken = await apiHelper.authenticateTestUser();
  });

  test.afterAll(async () => {
    // Cleanup test data
    await dbHelper.cleanupTestData(testIntersectionId);
    await apiHelper.cleanup();
  });

  test.describe('Real-time Traffic Monitoring', () => {
    test('should display live traffic data on dashboard', async ({ page }) => {
      await page.goto('/dashboard');

      // Wait for real-time data to load
      await page.waitForSelector('[data-testid="traffic-map"]');

      // Verify intersection markers are displayed
      const intersectionMarkers = page.locator('[data-testid="intersection-marker"]');
      await expect(intersectionMarkers).toHaveCount(await dbHelper.getActiveIntersectionCount());

      // Check if real-time data updates are working
      const initialVehicleCount = await page.locator('[data-testid="vehicle-count"]').textContent();
      await page.waitForTimeout(5000); // Wait for data refresh
      const updatedVehicleCount = await page.locator('[data-testid="vehicle-count"]').textContent();

      // Vehicle count should have changed (real-time update)
      expect(initialVehicleCount).not.toBe(updatedVehicleCount);
    });

    test('should show accurate congestion levels', async ({ page }) => {
      await page.goto(`/intersection/${testIntersectionId}`);

      // Verify congestion level is displayed
      const congestionLevel = page.locator('[data-testid="congestion-level"]');
      await expect(congestionLevel).toBeVisible();

      // Check if congestion level matches API data
      const apiCongestionLevel = await apiHelper.getIntersectionCongestion(testIntersectionId);
      const uiCongestionLevel = await congestionLevel.textContent();

      expect(uiCongestionLevel?.toLowerCase()).toBe(apiCongestionLevel.toLowerCase());
    });

    test('should handle WebSocket real-time updates', async ({ page }) => {
      await page.goto('/dashboard');

      // Establish WebSocket connection monitoring
      const wsMessages: any[] = [];
      wsHelper.onMessage((message) => wsMessages.push(message));

      // Simulate traffic data update
      await apiHelper.simulateTrafficUpdate(testIntersectionId, {
        vehicleCount: 200,
        averageSpeed: 25,
        congestionLevel: 'high'
      });

      // Wait for WebSocket update
      await page.waitForTimeout(2000);

      // Verify WebSocket message was received
      const trafficUpdate = wsMessages.find(msg => msg.type === 'traffic_update');
      expect(trafficUpdate).toBeDefined();
      expect(trafficUpdate.data.intersectionId).toBe(testIntersectionId);
      expect(trafficUpdate.data.vehicleCount).toBe(200);
    });
  });

  test.describe('Traffic Prediction System', () => {
    test('should display accurate traffic predictions', async ({ page }) => {
      await page.goto(`/intersection/${testIntersectionId}/predictions`);

      // Wait for prediction data to load
      await page.waitForSelector('[data-testid="prediction-chart"]');

      // Verify prediction accuracy indicator
      const accuracyIndicator = page.locator('[data-testid="prediction-accuracy"]');
      await expect(accuracyIndicator).toBeVisible();

      // Check if accuracy is above threshold
      const accuracyText = await accuracyIndicator.textContent();
      const accuracy = parseFloat(accuracyText?.replace('%', '') || '0');
      expect(accuracy).toBeGreaterThan(80); // Minimum 80% accuracy
    });

    test('should show prediction confidence intervals', async ({ page }) => {
      await page.goto(`/intersection/${testIntersectionId}/predictions`);

      // Verify confidence interval display
      const confidenceInterval = page.locator('[data-testid="confidence-interval"]');
      await expect(confidenceInterval).toBeVisible();

      // Check if confidence interval contains expected data
      const intervalText = await confidenceInterval.textContent();
      expect(intervalText).toContain('±');
      expect(intervalText).toContain('%');
    });

    test('should update predictions in real-time', async ({ page }) => {
      await page.goto(`/intersection/${testIntersectionId}/predictions`);

      // Get initial prediction
      const initialPrediction = await page.locator('[data-testid="next-hour-prediction"]').textContent();

      // Simulate traffic pattern change
      await apiHelper.simulateTrafficPatternChange(testIntersectionId, 'rush_hour');

      // Wait for prediction update
      await page.waitForTimeout(3000);

      // Verify prediction has been updated
      const updatedPrediction = await page.locator('[data-testid="next-hour-prediction"]').textContent();
      expect(initialPrediction).not.toBe(updatedPrediction);
    });
  });

  test.describe('Traffic Signal Optimization', () => {
    test('should optimize signal timing based on traffic data', async ({ page }) => {
      await page.goto('/traffic-control');

      // Select test intersection for optimization
      await page.click(`[data-testid="intersection-${testIntersectionId}"]`);

      // Trigger optimization
      await page.click('[data-testid="optimize-signals"]');

      // Wait for optimization to complete
      await page.waitForSelector('[data-testid="optimization-complete"]');

      // Verify optimization results
      const optimizationResults = page.locator('[data-testid="optimization-results"]');
      await expect(optimizationResults).toBeVisible();

      // Check if optimization improved traffic flow
      const improvementText = await optimizationResults.textContent();
      expect(improvementText).toContain('improvement');
    });

    test('should handle emergency optimization scenarios', async ({ page }) => {
      await page.goto('/traffic-control');

      // Simulate emergency situation
      await apiHelper.simulateEmergency(testIntersectionId, 'accident');

      // Verify emergency optimization was triggered
      await page.waitForSelector('[data-testid="emergency-optimization"]');

      // Check if emergency protocols are active
      const emergencyStatus = page.locator('[data-testid="emergency-status"]');
      await expect(emergencyStatus).toHaveText('Active');

      // Verify emergency signal timing
      const signalTiming = page.locator('[data-testid="emergency-timing"]');
      const timingText = await signalTiming.textContent();
      expect(timingText).toContain('emergency');
    });

    test('should maintain optimization during high load', async ({ page }) => {
      await page.goto('/traffic-control');

      // Simulate high traffic load
      await apiHelper.simulateHighLoad(testIntersectionId);

      // Verify system maintains optimization capability
      await page.waitForSelector('[data-testid="system-stable"]');

      // Check response times remain acceptable
      const responseTime = page.locator('[data-testid="response-time"]');
      const timeText = await responseTime.textContent();
      const time = parseFloat(timeText?.replace('ms', '') || '0');
      expect(time).toBeLessThan(2000); // Less than 2 seconds
    });
  });

  test.describe('Incident Management', () => {
    test('should report and display traffic incidents', async ({ page }) => {
      await page.goto('/incidents');

      // Report new incident
      await page.click('[data-testid="report-incident"]');
      await page.fill('[data-testid="incident-description"]', 'Test incident for E2E testing');
      await page.selectOption('[data-testid="incident-type"]', 'accident');
      await page.selectOption('[data-testid="incident-severity"]', 'moderate');
      await page.click('[data-testid="submit-incident"]');

      // Verify incident appears in list
      await page.waitForSelector(`[data-testid="incident-${testIntersectionId}"]`);

      // Check incident details
      const incidentStatus = page.locator('[data-testid="incident-status"]');
      await expect(incidentStatus).toHaveText('Reported');
    });

    test('should handle incident response workflow', async ({ page }) => {
      // Login as traffic operator
      const operatorToken = await apiHelper.authenticateOperator();
      await page.goto('/operator/incidents');

      // Find reported incident
      const incidentCard = page.locator(`[data-testid="incident-${testIntersectionId}"]`);
      await expect(incidentCard).toBeVisible();

      // Update incident status
      await page.click(`[data-testid="incident-${testIntersectionId}"]`);
      await page.selectOption('[data-testid="status-update"]', 'in_progress');
      await page.fill('[data-testid="response-notes"]', 'Dispatching response team');
      await page.click('[data-testid="update-status"]');

      // Verify status update
      await page.waitForSelector('[data-testid="status-in-progress"]');
      const updatedStatus = page.locator('[data-testid="incident-status"]');
      await expect(updatedStatus).toHaveText('In Progress');
    });

    test('should trigger automatic incident response', async ({ page }) => {
      await page.goto('/incidents');

      // Simulate automatic incident detection
      await apiHelper.simulateAutomaticIncident(testIntersectionId, 'congestion');

      // Verify automatic incident creation
      await page.waitForSelector('[data-testid="auto-incident"]');

      // Check if automatic response was triggered
      const autoResponse = page.locator('[data-testid="auto-response-triggered"]');
      await expect(autoResponse).toBeVisible();

      // Verify response actions
      const responseActions = page.locator('[data-testid="response-actions"]');
      const actionsText = await responseActions.textContent();
      expect(actionsText).toContain('signal optimization');
    });
  });

  test.describe('Analytics and Reporting', () => {
    test('should generate comprehensive traffic reports', async ({ page }) => {
      await page.goto('/analytics/reports');

      // Select report parameters
      await page.fill('[data-testid="start-date"]', '2024-01-01');
      await page.fill('[data-testid="end-date"]', '2024-01-01');
      await page.click(`[data-testid="intersection-${testIntersectionId}"]`);
      await page.click('[data-testid="generate-report"]');

      // Wait for report generation
      await page.waitForSelector('[data-testid="report-ready"]');

      // Verify report contains expected sections
      const reportSections = [
        'traffic-summary',
        'congestion-analysis',
        'prediction-accuracy',
        'optimization-impact',
        'environmental-metrics'
      ];

      for (const section of reportSections) {
        await expect(page.locator(`[data-testid="${section}"]`)).toBeVisible();
      }
    });

    test('should display real-time analytics dashboard', async ({ page }) => {
      await page.goto('/analytics/dashboard');

      // Verify dashboard loads with real-time data
      await page.waitForSelector('[data-testid="realtime-metrics"]');

      // Check key metrics are displayed
      const keyMetrics = [
        'average-speed',
        'total-vehicles',
        'congestion-index',
        'prediction-accuracy',
        'system-performance'
      ];

      for (const metric of keyMetrics) {
        await expect(page.locator(`[data-testid="${metric}"]`)).toBeVisible();
      }

      // Verify data updates in real-time
      const initialMetrics = await page.locator('[data-testid="total-vehicles"]').textContent();
      await page.waitForTimeout(5000);
      const updatedMetrics = await page.locator('[data-testid="total-vehicles"]').textContent();
      expect(initialMetrics).not.toBe(updatedMetrics);
    });

    test('should export analytics data in multiple formats', async ({ page }) => {
      await page.goto('/analytics/export');

      // Select export parameters
      await page.fill('[data-testid="export-start-date"]', '2024-01-01');
      await page.fill('[data-testid="export-end-date"]', '2024-01-01');
      await page.click(`[data-testid="export-intersection-${testIntersectionId}"]`);

      // Test different export formats
      const exportFormats = ['csv', 'json', 'pdf'];

      for (const format of exportFormats) {
        await page.selectOption('[data-testid="export-format"]', format);
        await page.click('[data-testid="export-data"]');

        // Wait for export to complete
        await page.waitForSelector('[data-testid="export-complete"]');

        // Verify download was triggered (in real implementation)
        // This would check browser download events
        const exportStatus = page.locator('[data-testid="export-status"]');
        await expect(exportStatus).toHaveText('Export completed successfully');
      }
    });
  });

  test.describe('Mobile Application Integration', () => {
    test('should sync data between web and mobile platforms', async ({ page }) => {
      // Simulate mobile app data sync
      await apiHelper.simulateMobileSync(testUserToken);

      await page.goto('/user/profile');

      // Verify mobile sync status
      const syncStatus = page.locator('[data-testid="mobile-sync-status"]');
      await expect(syncStatus).toHaveText('Synced');

      // Check if mobile preferences are reflected
      const mobilePreferences = page.locator('[data-testid="mobile-preferences"]');
      await expect(mobilePreferences).toBeVisible();
    });

    test('should handle offline mobile functionality', async ({ page }) => {
      // Simulate offline mobile scenario
      await apiHelper.simulateOfflineMode(testUserToken);

      await page.goto('/user/profile');

      // Verify offline indicator
      const offlineIndicator = page.locator('[data-testid="offline-indicator"]');
      await expect(offlineIndicator).toBeVisible();

      // Check offline data availability
      const offlineData = page.locator('[data-testid="offline-data-available"]');
      await expect(offlineData).toHaveText('Available');
    });
  });

  test.describe('System Performance and Scalability', () => {
    test('should handle high concurrent user load', async ({ page, context }) => {
      // Create multiple browser contexts to simulate concurrent users
      const pages: Page[] = [page];

      for (let i = 0; i < 4; i++) {
        const newPage = await context.newPage();
        pages.push(newPage);
      }

      // Load dashboard on all pages simultaneously
      const loadPromises = pages.map(async (p) => {
        await p.goto('/dashboard');
        await p.waitForSelector('[data-testid="traffic-map"]');
        return p;
      });

      await Promise.all(loadPromises);

      // Verify all pages loaded successfully
      for (const p of pages) {
        await expect(p.locator('[data-testid="traffic-map"]')).toBeVisible();
      }

      // Check system performance under load
      const performanceMetrics = page.locator('[data-testid="system-performance"]');
      const performanceText = await performanceMetrics.textContent();

      // Ensure response times remain acceptable under load
      expect(performanceText).toContain('Normal');
    });

    test('should maintain functionality during network issues', async ({ page }) => {
      await page.goto('/dashboard');

      // Simulate network degradation
      await apiHelper.simulateNetworkIssues();

      // Verify graceful degradation
      await page.waitForSelector('[data-testid="offline-mode"]');

      // Check if cached data is available
      const cachedData = page.locator('[data-testid="cached-data"]');
      await expect(cachedData).toBeVisible();

      // Verify basic functionality still works
      const basicFeatures = page.locator('[data-testid="basic-features"]');
      await expect(basicFeatures).toHaveText('Available');
    });

    test('should recover from temporary service outages', async ({ page }) => {
      await page.goto('/dashboard');

      // Simulate service outage
      await apiHelper.simulateServiceOutage('traffic-data-service', 30000); // 30 seconds

      // Verify outage handling
      await page.waitForSelector('[data-testid="service-outage"]');

      // Wait for service recovery
      await page.waitForSelector('[data-testid="service-recovered"]');

      // Verify full functionality restored
      const fullFunctionality = page.locator('[data-testid="full-functionality"]');
      await expect(fullFunctionality).toHaveText('Restored');
    });
  });

  test.describe('Security and Compliance', () => {
    test('should enforce proper authentication and authorization', async ({ page }) => {
      // Try to access protected route without authentication
      await page.goto('/admin/system-health');

      // Should redirect to login
      await expect(page).toHaveURL(/\/login/);

      // Try to access with insufficient permissions
      await apiHelper.authenticateRegularUser();
      await page.goto('/admin/system-health');

      // Should show access denied
      const accessDenied = page.locator('[data-testid="access-denied"]');
      await expect(accessDenied).toBeVisible();
    });

    test('should validate and sanitize user inputs', async ({ page }) => {
      await page.goto('/incidents/report');

      // Test XSS prevention
      await page.fill('[data-testid="incident-description"]', '<script>alert("xss")</script>');
      await page.click('[data-testid="submit-incident"]');

      // Verify input was sanitized
      const submittedDescription = page.locator('[data-testid="submitted-description"]');
      const descriptionText = await submittedDescription.textContent();
      expect(descriptionText).not.toContain('<script>');
    });

    test('should handle rate limiting properly', async ({ page }) => {
      // Make rapid API calls to trigger rate limiting
      const rateLimitPromises = [];
      for (let i = 0; i < 150; i++) {
        rateLimitPromises.push(apiHelper.makeAPICall('/api/traffic/data'));
      }

      const results = await Promise.allSettled(rateLimitPromises);

      // Verify some requests were rate limited
      const rateLimitedCount = results.filter(result =>
        result.status === 'rejected' &&
        result.reason?.response?.status === 429
      ).length;

      expect(rateLimitedCount).toBeGreaterThan(0);
    });
  });

  test.describe('Data Integrity and Consistency', () => {
    test('should maintain data consistency across services', async ({ page }) => {
      // Make a change through the UI
      await page.goto(`/intersection/${testIntersectionId}`);
      await page.click('[data-testid="edit-intersection"]');
      await page.fill('[data-testid="intersection-name"]', 'Updated Test Intersection');
      await page.click('[data-testid="save-changes"]');

      // Verify change is reflected in API
      const apiData = await apiHelper.getIntersection(testIntersectionId);
      expect(apiData.name).toBe('Updated Test Intersection');

      // Verify change is reflected in database
      const dbData = await dbHelper.getIntersection(testIntersectionId);
      expect(dbData.name).toBe('Updated Test Intersection');
    });

    test('should handle concurrent data modifications', async ({ page, context }) => {
      // Create multiple browser contexts
      const page1 = page;
      const page2 = await context.newPage();

      // Both pages edit the same intersection simultaneously
      await page1.goto(`/intersection/${testIntersectionId}`);
      await page2.goto(`/intersection/${testIntersectionId}`);

      await page1.click('[data-testid="edit-intersection"]');
      await page2.click('[data-testid="edit-intersection"]');

      await page1.fill('[data-testid="intersection-name"]', 'Name from Page 1');
      await page2.fill('[data-testid="intersection-name"]', 'Name from Page 2');

      await page1.click('[data-testid="save-changes"]');
      await page2.click('[data-testid="save-changes"]');

      // Verify one change succeeded and one was handled gracefully
      const finalData = await apiHelper.getIntersection(testIntersectionId);
      expect(['Name from Page 1', 'Name from Page 2']).toContain(finalData.name);

      // Check for conflict resolution message
      const conflictMessage = page2.locator('[data-testid="conflict-message"]');
      await expect(conflictMessage).toBeVisible();
    });
  });
});

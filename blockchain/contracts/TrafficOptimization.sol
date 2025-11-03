// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title TrafficOptimization Smart Contract
 * @dev Manages traffic optimization incentives, penalties, and rewards on the blockchain
 * @author Smart City Traffic Optimizer Team
 */
contract TrafficOptimization {
    // State variables
    address public owner;
    address public oracle;

    // Contract configuration
    uint256 public constant MINIMUM_STAKE = 0.1 ether;
    uint256 public constant REWARD_MULTIPLIER = 100; // Basis points
    uint256 public constant PENALTY_MULTIPLIER = 50; // Basis points
    uint256 public constant MAX_DAILY_REWARDS = 10 ether;
    uint256 public constant COOLDOWN_PERIOD = 1 hours;

    // Enums
    enum OptimizationType {
        SIGNAL_TIMING,
        ROUTE_SUGGESTION,
        PARKING_ALLOCATION,
        EMERGENCY_RESPONSE,
        CONGESTION_MANAGEMENT
    }

    enum RewardStatus {
        PENDING,
        APPROVED,
        REJECTED,
        CLAIMED
    }

    enum PenaltyType {
        TRAFFIC_VIOLATION,
        FALSE_REPORTING,
        SYSTEM_ABUSE,
        CONTRACT_BREACH
    }

    // Structs
    struct OptimizationRecord {
        uint256 id;
        address submitter;
        OptimizationType optimizationType;
        string description;
        uint256 timestamp;
        uint256 effectiveness; // 0-100 percentage
        uint256 impact; // Number of vehicles affected
        bytes32 dataHash; // Hash of optimization data
        bool verified;
        uint256 rewardAmount;
        RewardStatus rewardStatus;
    }

    struct UserProfile {
        address userAddress;
        uint256 totalStaked;
        uint256 reputationScore; // 0-1000
        uint256 optimizationsSubmitted;
        uint256 optimizationsVerified;
        uint256 totalRewards;
        uint256 totalPenalties;
        uint256 lastActivity;
        bool isActive;
        mapping(PenaltyType => uint256) penalties;
    }

    struct TrafficEvent {
        uint256 id;
        string eventType;
        string location;
        uint256 timestamp;
        uint256 severity;
        string description;
        address reporter;
        bool verified;
        uint256 verificationReward;
        bytes32 evidenceHash;
    }

    struct CongestionZone {
        uint256 id;
        string name;
        string coordinates; // GeoJSON or simplified format
        uint256 severity;
        uint256 vehicleCount;
        uint256 averageSpeed;
        uint256 timestamp;
        bool active;
        uint256 optimizationAttempts;
        uint256 lastOptimization;
    }

    // Mappings
    mapping(uint256 => OptimizationRecord) public optimizationRecords;
    mapping(address => UserProfile) public userProfiles;
    mapping(uint256 => TrafficEvent) public trafficEvents;
    mapping(uint256 => CongestionZone) public congestionZones;
    mapping(address => uint256[]) public userOptimizations;
    mapping(address => uint256[]) public userEvents;
    mapping(bytes32 => bool) public usedHashes; // Prevent hash reuse

    // Arrays for iteration
    uint256[] public optimizationIds;
    uint256[] public eventIds;
    uint256[] public zoneIds;

    // Counters
    uint256 public optimizationCounter;
    uint256 public eventCounter;
    uint256 public zoneCounter;

    // Events
    event OptimizationSubmitted(
        uint256 indexed optimizationId,
        address indexed submitter,
        OptimizationType optimizationType,
        uint256 effectiveness
    );

    event OptimizationVerified(
        uint256 indexed optimizationId,
        bool approved,
        uint256 rewardAmount
    );

    event RewardClaimed(
        address indexed user,
        uint256 amount,
        uint256 optimizationId
    );

    event PenaltyApplied(
        address indexed user,
        PenaltyType penaltyType,
        uint256 amount
    );

    event TrafficEventReported(
        uint256 indexed eventId,
        address indexed reporter,
        string eventType,
        uint256 severity
    );

    event CongestionZoneUpdated(
        uint256 indexed zoneId,
        uint256 severity,
        uint256 vehicleCount
    );

    event ReputationUpdated(
        address indexed user,
        uint256 newScore,
        string reason
    );

    // Modifiers
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner can call this function");
        _;
    }

    modifier onlyOracle() {
        require(msg.sender == oracle, "Only oracle can call this function");
        _;
    }

    modifier validStake() {
        require(msg.value >= MINIMUM_STAKE, "Minimum stake required");
        _;
    }

    modifier cooldownCheck() {
        require(
            userProfiles[msg.sender].lastActivity + COOLDOWN_PERIOD <= block.timestamp,
            "Cooldown period not elapsed"
        );
        _;
    }

    modifier activeUser() {
        require(userProfiles[msg.sender].isActive, "User account not active");
        _;
    }

    // Constructor
    constructor(address _oracle) {
        owner = msg.sender;
        oracle = _oracle;
    }

    // External functions

    /**
     * @dev Submit a traffic optimization
     * @param optimizationType Type of optimization
     * @param description Description of the optimization
     * @param effectiveness Effectiveness score (0-100)
     * @param impact Number of vehicles affected
     * @param dataHash Hash of optimization data
     */
    function submitOptimization(
        OptimizationType optimizationType,
        string calldata description,
        uint256 effectiveness,
        uint256 impact,
        bytes32 dataHash
    ) external payable validStake activeUser cooldownCheck {
        require(effectiveness <= 100, "Effectiveness must be 0-100");
        require(!usedHashes[dataHash], "Data hash already used");
        require(bytes(description).length > 0, "Description required");

        optimizationCounter++;
        uint256 optimizationId = optimizationCounter;

        optimizationRecords[optimizationId] = OptimizationRecord({
            id: optimizationId,
            submitter: msg.sender,
            optimizationType: optimizationType,
            description: description,
            timestamp: block.timestamp,
            effectiveness: effectiveness,
            impact: impact,
            dataHash: dataHash,
            verified: false,
            rewardAmount: 0,
            rewardStatus: RewardStatus.PENDING
        });

        usedHashes[dataHash] = true;
        optimizationIds.push(optimizationId);
        userOptimizations[msg.sender].push(optimizationId);

        // Initialize user profile if new
        if (userProfiles[msg.sender].totalStaked == 0) {
            userProfiles[msg.sender] = UserProfile({
                userAddress: msg.sender,
                totalStaked: 0,
                reputationScore: 500, // Start with neutral reputation
                optimizationsSubmitted: 0,
                optimizationsVerified: 0,
                totalRewards: 0,
                totalPenalties: 0,
                lastActivity: block.timestamp,
                isActive: true
            });
        }

        userProfiles[msg.sender].totalStaked += msg.value;
        userProfiles[msg.sender].optimizationsSubmitted++;
        userProfiles[msg.sender].lastActivity = block.timestamp;

        emit OptimizationSubmitted(optimizationId, msg.sender, optimizationType, effectiveness);
    }

    /**
     * @dev Verify an optimization (only oracle)
     * @param optimizationId ID of the optimization to verify
     * @param approved Whether the optimization is approved
     * @param rewardAmount Amount of reward in wei
     */
    function verifyOptimization(
        uint256 optimizationId,
        bool approved,
        uint256 rewardAmount
    ) external onlyOracle {
        require(optimizationId > 0 && optimizationId <= optimizationCounter, "Invalid optimization ID");

        OptimizationRecord storage record = optimizationRecords[optimizationId];
        require(!record.verified, "Optimization already verified");
        require(rewardAmount <= MAX_DAILY_REWARDS, "Reward amount too high");

        record.verified = true;
        record.rewardStatus = approved ? RewardStatus.APPROVED : RewardStatus.REJECTED;
        record.rewardAmount = approved ? rewardAmount : 0;

        address submitter = record.submitter;

        if (approved) {
            userProfiles[submitter].optimizationsVerified++;
            userProfiles[submitter].totalRewards += rewardAmount;

            // Update reputation
            uint256 reputationIncrease = (record.effectiveness * record.impact) / 1000;
            updateReputation(submitter, int256(reputationIncrease), "Optimization approved");
        } else {
            // Apply penalty for poor optimization
            uint256 penalty = MINIMUM_STAKE / 2;
            userProfiles[submitter].totalPenalties += penalty;

            // Update reputation
            updateReputation(submitter, -50, "Optimization rejected");
        }

        emit OptimizationVerified(optimizationId, approved, record.rewardAmount);
    }

    /**
     * @dev Claim approved rewards
     * @param optimizationId ID of the optimization with approved reward
     */
    function claimReward(uint256 optimizationId) external {
        require(optimizationId > 0 && optimizationId <= optimizationCounter, "Invalid optimization ID");

        OptimizationRecord storage record = optimizationRecords[optimizationId];
        require(record.submitter == msg.sender, "Not the submitter");
        require(record.rewardStatus == RewardStatus.APPROVED, "Reward not approved");
        require(record.rewardAmount > 0, "No reward to claim");

        record.rewardStatus = RewardStatus.CLAIMED;

        // Transfer reward
        payable(msg.sender).transfer(record.rewardAmount);

        emit RewardClaimed(msg.sender, record.rewardAmount, optimizationId);
    }

    /**
     * @dev Report a traffic event
     * @param eventType Type of traffic event
     * @param location Location description
     * @param severity Severity level (1-10)
     * @param description Event description
     * @param evidenceHash Hash of evidence data
     */
    function reportTrafficEvent(
        string calldata eventType,
        string calldata location,
        uint256 severity,
        string calldata description,
        bytes32 evidenceHash
    ) external activeUser {
        require(severity >= 1 && severity <= 10, "Severity must be 1-10");
        require(!usedHashes[evidenceHash], "Evidence hash already used");

        eventCounter++;
        uint256 eventId = eventCounter;

        trafficEvents[eventId] = TrafficEvent({
            id: eventId,
            eventType: eventType,
            location: location,
            timestamp: block.timestamp,
            severity: severity,
            description: description,
            reporter: msg.sender,
            verified: false,
            verificationReward: 0,
            evidenceHash: evidenceHash
        });

        usedHashes[evidenceHash] = true;
        eventIds.push(eventId);
        userEvents[msg.sender].push(eventId);

        userProfiles[msg.sender].lastActivity = block.timestamp;

        emit TrafficEventReported(eventId, msg.sender, eventType, severity);
    }

    /**
     * @dev Verify a traffic event (only oracle)
     * @param eventId ID of the event to verify
     * @param verified Whether the event is verified
     * @param rewardAmount Reward for reporting
     */
    function verifyTrafficEvent(
        uint256 eventId,
        bool verified,
        uint256 rewardAmount
    ) external onlyOracle {
        require(eventId > 0 && eventId <= eventCounter, "Invalid event ID");

        TrafficEvent storage event = trafficEvents[eventId];
        require(!event.verified, "Event already verified");

        event.verified = verified;
        event.verificationReward = verified ? rewardAmount : 0;

        if (verified && rewardAmount > 0) {
            userProfiles[event.reporter].totalRewards += rewardAmount;

            // Update reputation
            uint256 reputationIncrease = event.severity * 10; // Higher severity = higher reputation gain
            updateReputation(event.reporter, int256(reputationIncrease), "Event verified");
        }
    }

    /**
     * @dev Update congestion zone data
     * @param zoneId ID of the congestion zone
     * @param severity Current severity level
     * @param vehicleCount Current vehicle count
     * @param averageSpeed Average speed in the zone
     */
    function updateCongestionZone(
        uint256 zoneId,
        uint256 severity,
        uint256 vehicleCount,
        uint256 averageSpeed
    ) external onlyOracle {
        require(zoneId > 0 && zoneId <= zoneCounter, "Invalid zone ID");

        CongestionZone storage zone = congestionZones[zoneId];
        zone.severity = severity;
        zone.vehicleCount = vehicleCount;
        zone.averageSpeed = averageSpeed;
        zone.timestamp = block.timestamp;

        emit CongestionZoneUpdated(zoneId, severity, vehicleCount);
    }

    /**
     * @dev Apply penalty to a user
     * @param user Address of the user
     * @param penaltyType Type of penalty
     * @param amount Amount of penalty in wei
     */
    function applyPenalty(
        address user,
        PenaltyType penaltyType,
        uint256 amount
    ) external onlyOracle {
        require(amount > 0, "Penalty amount must be positive");

        userProfiles[user].totalPenalties += amount;
        userProfiles[user].penalties[penaltyType]++;

        // Update reputation
        uint256 reputationDecrease = amount / 10**14; // Scale penalty to reputation decrease
        updateReputation(user, -int256(reputationDecrease), "Penalty applied");

        emit PenaltyApplied(user, penaltyType, amount);
    }

    /**
     * @dev Create a new congestion zone
     * @param name Name of the zone
     * @param coordinates Geographic coordinates
     */
    function createCongestionZone(
        string calldata name,
        string calldata coordinates
    ) external onlyOracle {
        zoneCounter++;
        uint256 zoneId = zoneCounter;

        congestionZones[zoneId] = CongestionZone({
            id: zoneId,
            name: name,
            coordinates: coordinates,
            severity: 0,
            vehicleCount: 0,
            averageSpeed: 0,
            timestamp: block.timestamp,
            active: true,
            optimizationAttempts: 0,
            lastOptimization: 0
        });

        zoneIds.push(zoneId);
    }

    // Internal functions

    /**
     * @dev Update user reputation
     * @param user User address
     * @param change Reputation change (positive or negative)
     * @param reason Reason for change
     */
    function updateReputation(address user, int256 change, string memory reason) internal {
        UserProfile storage profile = userProfiles[user];

        if (change > 0) {
            profile.reputationScore = uint256(int256(profile.reputationScore) + change);
        } else {
            uint256 decrease = uint256(-change);
            if (profile.reputationScore > decrease) {
                profile.reputationScore -= decrease;
            } else {
                profile.reputationScore = 0;
            }
        }

        // Cap reputation at 1000
        if (profile.reputationScore > 1000) {
            profile.reputationScore = 1000;
        }

        emit ReputationUpdated(user, profile.reputationScore, reason);
    }

    // View functions

    /**
     * @dev Get optimization record details
     * @param optimizationId ID of the optimization
     * @return OptimizationRecord struct
     */
    function getOptimization(uint256 optimizationId) external view returns (OptimizationRecord memory) {
        require(optimizationId > 0 && optimizationId <= optimizationCounter, "Invalid optimization ID");
        return optimizationRecords[optimizationId];
    }

    /**
     * @dev Get user profile
     * @param user User address
     * @return UserProfile struct
     */
    function getUserProfile(address user) external view returns (
        address userAddress,
        uint256 totalStaked,
        uint256 reputationScore,
        uint256 optimizationsSubmitted,
        uint256 optimizationsVerified,
        uint256 totalRewards,
        uint256 totalPenalties,
        uint256 lastActivity,
        bool isActive
    ) {
        UserProfile storage profile = userProfiles[user];
        return (
            profile.userAddress,
            profile.totalStaked,
            profile.reputationScore,
            profile.optimizationsSubmitted,
            profile.optimizationsVerified,
            profile.totalRewards,
            profile.totalPenalties,
            profile.lastActivity,
            profile.isActive
        );
    }

    /**
     * @dev Get traffic event details
     * @param eventId ID of the event
     * @return TrafficEvent struct
     */
    function getTrafficEvent(uint256 eventId) external view returns (TrafficEvent memory) {
        require(eventId > 0 && eventId <= eventCounter, "Invalid event ID");
        return trafficEvents[eventId];
    }

    /**
     * @dev Get congestion zone details
     * @param zoneId ID of the zone
     * @return CongestionZone struct
     */
    function getCongestionZone(uint256 zoneId) external view returns (CongestionZone memory) {
        require(zoneId > 0 && zoneId <= zoneCounter, "Invalid zone ID");
        return congestionZones[zoneId];
    }

    /**
     * @dev Get user's optimization count
     * @param user User address
     * @return Number of optimizations
     */
    function getUserOptimizationCount(address user) external view returns (uint256) {
        return userOptimizations[user].length;
    }

    /**
     * @dev Get user's event count
     * @param user User address
     * @return Number of events
     */
    function getUserEventCount(address user) external view returns (uint256) {
        return userEvents[user].length;
    }

    /**
     * @dev Get total contract balance
     * @return Contract balance in wei
     */
    function getContractBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /**
     * @dev Get pending rewards for a user
     * @param user User address
     * @return Total pending rewards
     */
    function getPendingRewards(address user) external view returns (uint256) {
        uint256 totalPending = 0;

        for (uint256 i = 0; i < userOptimizations[user].length; i++) {
            uint256 optimizationId = userOptimizations[user][i];
            OptimizationRecord storage record = optimizationRecords[optimizationId];

            if (record.rewardStatus == RewardStatus.APPROVED) {
                totalPending += record.rewardAmount;
            }
        }

        return totalPending;
    }

    // Administrative functions

    /**
     * @dev Update oracle address
     * @param newOracle New oracle address
     */
    function updateOracle(address newOracle) external onlyOwner {
        require(newOracle != address(0), "Invalid oracle address");
        oracle = newOracle;
    }

    /**
     * @dev Emergency pause/unpause
     * @param paused Pause state
     */
    function setPaused(bool paused) external onlyOwner {
        // Implementation would include circuit breaker pattern
    }

    /**
     * @dev Withdraw contract funds (emergency)
     * @param amount Amount to withdraw
     */
    function emergencyWithdraw(uint256 amount) external onlyOwner {
        require(amount <= address(this).balance, "Insufficient balance");
        payable(owner).transfer(amount);
    }

    /**
     * @dev Transfer ownership
     * @param newOwner New owner address
     */
    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid owner address");
        owner = newOwner;
    }

    // Fallback function
    receive() external payable {
        // Accept payments for staking
    }
}

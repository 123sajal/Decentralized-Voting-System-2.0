
pragma solidity ^0.5.15;

contract Voting {
    struct Candidate {
        uint id;
        string name;
        string party; 
        uint voteCount;
    }

    mapping (uint => Candidate) public candidates;
    mapping (address => uint) public voterElectionRound; // Track which election round voter voted in
    
    uint public countCandidates;
    uint256 public votingEnd;
    uint256 public votingStart;
    uint public currentElectionRound = 1; // Start with election round 1


    function addCandidate(string memory name, string memory party) public  returns(uint) {
               countCandidates ++;
               candidates[countCandidates] = Candidate(countCandidates, name, party, 0);
               return countCandidates;
    }
   
    function vote(uint candidateID) public {
       require(candidateID > 0 && candidateID <= countCandidates, "Invalid candidate ID");

       // Check if voter has already voted in current election round
       require(voterElectionRound[msg.sender] < currentElectionRound, "Already voted in this election");
              
       voterElectionRound[msg.sender] = currentElectionRound;
       
       candidates[candidateID].voteCount ++;      
    }
    
    function checkVote() public view returns(bool){
        return voterElectionRound[msg.sender] >= currentElectionRound;
    }
       
    function getCountCandidates() public view returns(uint) {
        return countCandidates;
    }

    function getCandidate(uint candidateID) public view returns (uint,string memory, string memory,uint) {
        return (candidateID,candidates[candidateID].name,candidates[candidateID].party,candidates[candidateID].voteCount);
    }

    function setDates(uint256 _startDate, uint256 _endDate) public{
        require(_endDate > _startDate, "End date must be after start date");
        // More flexible date setting - allow admin to update dates
        votingEnd = _endDate;
        votingStart = _startDate;
    }

    function getDates() public view returns (uint256,uint256) {
      return (votingStart,votingEnd);
    }
    
    function isVotingEnded() public view returns (bool) {
        return (votingEnd > 0 && now > votingEnd);
    }
    
    bool public resultsPublished = false;
    
    function getWinner() public view returns (uint, string memory, string memory, uint) {
        require(resultsPublished || isVotingEnded(), "Results not yet published");
        
        uint winnerId = 0;
        uint maxVotes = 0;
        
        for (uint i = 1; i <= countCandidates; i++) {
            if (candidates[i].voteCount > maxVotes) {
                maxVotes = candidates[i].voteCount;
                winnerId = i;
            }
        }
        
        require(winnerId > 0, "No winner found");
        
        return (winnerId, candidates[winnerId].name, candidates[winnerId].party, candidates[winnerId].voteCount);
    }
    
    function declareResults() public {
        require(countCandidates > 0, "No candidates available");
        require(!resultsPublished, "Results already published");
        resultsPublished = true;
    }
    
    function areResultsPublished() public view returns (bool) {
        return resultsPublished;
    }
    
    function startNewElection() public {
        // Reset all election data
        countCandidates = 0;
        votingStart = 0;
        votingEnd = 0;
        resultsPublished = false;
        
        // Increment election round - this effectively resets all voter records
        currentElectionRound++;
        
        // Clear all candidates (reset mapping by setting count to 0)
        // Note: In Solidity, we can't delete mapping entries, but setting countCandidates to 0
        // effectively makes them inaccessible through normal functions
        
        // Voters can now vote again because they haven't voted in the new election round
    }
}

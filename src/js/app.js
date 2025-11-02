//import "../css/style.css"

const Web3 = require('web3');
const contract = require('@truffle/contract');

const votingArtifacts = require('../../build/contracts/Voting.json');
var VotingContract = contract(votingArtifacts)

window.App = {
  contract: null,

  // Function to get logged-in user from JWT token
  getLoggedInUser: function() {
    try {
      var adminToken = localStorage.getItem('jwtTokenAdmin');
      var voterToken = localStorage.getItem('jwtTokenVoter');
      var token = adminToken || voterToken;
      
      console.log("Checking tokens:", {
        adminToken: adminToken ? "Found" : "Not found",
        voterToken: voterToken ? "Found" : "Not found",
        selectedToken: token ? "Found" : "Not found"
      });
      
      if (!token) {
        console.log("No JWT token found in localStorage");
        return null;
      }
      
      // Decode JWT token (simple base64 decode for payload)
      var parts = token.split('.');
      if (parts.length !== 3) {
        console.log("Invalid JWT token format");
        return null;
      }
      
      var payload = parts[1];
      // Add padding if needed for base64 decoding
      payload += '='.repeat((4 - payload.length % 4) % 4);
      
      var decoded = JSON.parse(atob(payload));
      console.log("Decoded JWT payload:", decoded);
      
      return decoded.voter_id || decoded.username || decoded.user_id;
    } catch (error) {
      console.error("Error decoding token:", error);
      return null;
    }
  },

  updateLoginDisplay: function() {
    var loggedInUser = App.getLoggedInUser();
    console.log("Updating login display, user:", loggedInUser);
    
    if (loggedInUser) {
      $("#accountAddress").html("Login ID: " + loggedInUser + " <button onclick='App.updateLoginDisplay()' style='margin-left: 10px; padding: 2px 6px; font-size: 10px;'>Refresh</button>");
    } else {
      // Show debugging info
      var adminToken = localStorage.getItem('jwtTokenAdmin');
      var voterToken = localStorage.getItem('jwtTokenVoter');
      
      $("#accountAddress").html(`
        <span style='color: red;'>Login ID: Not detected</span><br>
        <small>Admin Token: ${adminToken ? 'Found' : 'Missing'}</small><br>
        <small>Voter Token: ${voterToken ? 'Found' : 'Missing'}</small><br>
        <button onclick='App.updateLoginDisplay()' style='margin-top: 5px; padding: 2px 6px; font-size: 10px;'>Refresh Login</button>
      `);
    }
  },
  
  eventStart: function() { 
    console.log("Starting app...");
    
    // Request MetaMask accounts
    window.ethereum.request({ method: 'eth_requestAccounts' }).then(function() {
      VotingContract.setProvider(window.ethereum);
      VotingContract.defaults({from: window.ethereum.selectedAddress, gas: 6654755});

      // Load account data
      App.account = window.ethereum.selectedAddress;
      
      // Get logged-in user from JWT token
      // Simple Login ID display with Ganache address
      $("#accountAddress").html("Login ID: " + window.ethereum.selectedAddress);
      
      // Deploy contract and initialize
      VotingContract.deployed().then(function(instance) {
        App.contract = instance;
        console.log("Contract deployed at:", instance.address);
        
        // Initialize all components
        App.loadCandidates();
        App.loadDates();
        App.checkVoteStatus();
        App.bindEvents();
        
      }).catch(function(err) {
        console.error("Contract deployment error:", err);
        alert("Error connecting to smart contract. Make sure Ganache is running and contract is deployed.");
      });
      
    }).catch(function(err) {
      console.error("MetaMask connection error:", err);
      alert("Please connect MetaMask and try again.");
    });
  },

  loadCandidates: function() {
    console.log("Loading candidates...");
    
    // First check if results are published
    App.contract.areResultsPublished().then(function(resultsPublished) {
      console.log("Results published:", resultsPublished);
      
      if (resultsPublished) {
        // Show winner only
        App.showWinner();
      } else {
        // Show all candidates for voting
        App.showAllCandidates();
      }
    }).catch(function(err) {
      console.error("Error checking results status:", err);
      // Fallback to showing all candidates
      App.showAllCandidates();
    });
  },

  showAllCandidates: function() {
    App.contract.getCountCandidates().then(function(countCandidates) {
      console.log("Number of candidates:", countCandidates.toNumber());
      
      // Clear existing candidates
      $("#boxCandidate").empty();
      
      if (countCandidates.toNumber() == 0) {
        $("#boxCandidate").html(`
          <tr>
            <td colspan="3">
              <div class="no-candidates">
                <i class="fas fa-users fa-3x mb-3 text-muted"></i>
                <h5>No Candidates Available</h5>
                <p>The admin needs to add candidates before voting can begin.</p>
              </div>
            </td>
          </tr>
        `);
      } else {
        // Load each candidate
        for (var i = 1; i <= countCandidates.toNumber(); i++) {
          App.loadSingleCandidate(i);
        }
      }
      
      window.countCandidates = countCandidates.toNumber();
    }).catch(function(err) {
      console.error("Error loading candidates:", err);
      $("#boxCandidate").html("<tr><td colspan='3' style='text-align: center; color: red;'>Error loading candidates</td></tr>");
    });
  },

  showWinner: function() {
    console.log("Showing winner...");
    
    // Hide voting section
    $("#vote").hide();
    
    App.contract.getWinner().then(function(winner) {
      var winnerId = winner[0].toNumber();
      var winnerName = winner[1];
      var winnerParty = winner[2];
      var winnerVotes = winner[3].toNumber();
      
      console.log("Winner:", {winnerId, winnerName, winnerParty, winnerVotes});
      
      $("#boxCandidate").html(`
        <tr>
          <td colspan="3">
            <div class="winner-display">
              <i class="fas fa-trophy fa-3x mb-3"></i>
              <div class="winner-name">🏆 ${winnerName}</div>
              <div class="h5">${winnerParty}</div>
              <div class="h6 mt-3">${winnerVotes} Total Votes</div>
            </div>
          </td>
        </tr>
      `);
      
      $("#msg").html(`
        <div class="alert alert-success" role="alert">
          <h4 class="alert-heading">🎉 Election Results Declared!</h4>
          <p class="mb-0">Congratulations to <strong>${winnerName}</strong> from <strong>${winnerParty}</strong> for winning the election!</p>
        </div>
      `);
      
    }).catch(function(err) {
      console.error("Error getting winner:", err);
      $("#boxCandidate").html("<tr><td colspan='3' style='text-align: center; color: red;'>Error loading results</td></tr>");
      $("#msg").html("<p style='color: red;'>Error loading election results</p>");
    });
  },

  loadSingleCandidate: function(candidateId) {
    App.contract.getCandidate(candidateId).then(function(data) {
      var id = data[0].toNumber();
      var name = data[1];
      var party = data[2];
      var voteCount = data[3].toNumber();
      
      console.log("Loaded candidate:", {id, name, party, voteCount});
      
      var viewCandidates = `
        <tr>
          <td colspan="3">
            <div class="candidate-row">
              <div class="row align-items-center">
                <div class="col-md-6">
                  <input class="candidate-radio" type="radio" name="candidate" value="${id}" id="candidate${id}">
                  <label for="candidate${id}" class="candidate-name">${name}</label>
                  <div class="candidate-party">${party}</div>
                </div>
                <div class="col-md-3">
                  <span class="badge bg-primary">${party}</span>
                </div>
                <div class="col-md-3 text-end">
                  <span class="vote-count">${voteCount} votes</span>
                </div>
              </div>
            </div>
          </td>
        </tr>`;
      
      $("#boxCandidate").append(viewCandidates);
    }).catch(function(err) {
      console.error("Error loading candidate " + candidateId + ":", err);
    });
  },

  loadDates: function() {
    console.log("Loading voting dates...");
    
    App.contract.getDates().then(function(result) {
      var startDate = new Date(result[0].toNumber() * 1000);
      var endDate = new Date(result[1].toNumber() * 1000);
      
      if (result[0].toNumber() == 0 || result[1].toNumber() == 0) {
        $("#dates").text("Voting dates not set yet");
      } else {
        $("#dates").text(startDate.toDateString() + " - " + endDate.toDateString());
      }
    }).catch(function(err) {
      console.error("Error loading dates:", err);
      $("#dates").text("Error loading dates");
    });
  },

  checkVoteStatus: function() {
    console.log("Checking vote status...");
    
    App.contract.checkVote().then(function(voted) {
      console.log("Has voted:", voted);
      
      if (!voted) {
        $("#voteButton").attr("disabled", false);
        console.log("Vote button enabled");
      } else {
        $("#voteButton").attr("disabled", true);
        $("#msg").html("<p style='color: orange;'>You have already voted!</p>");
        console.log("User has already voted");
      }
    }).catch(function(err) {
      console.error("Error checking vote status:", err);
      // Enable vote button if we can't check status
      $("#voteButton").attr("disabled", false);
    });
  },

  bindEvents: function() {
    console.log("Binding events...");
    
    // Add Candidate Event
    $('#addCandidate').off('click').on('click', function() {
      var nameCandidate = $('#name').val().trim();
      var partyCandidate = $('#party').val().trim();
      
      if (!nameCandidate || !partyCandidate) {
        alert("Please enter both candidate name and party");
        return;
      }
      
      console.log("Adding candidate:", nameCandidate, partyCandidate);
      
      App.contract.addCandidate(nameCandidate, partyCandidate).then(function(result) {
        console.log("Candidate added:", result);
        alert("Candidate '" + nameCandidate + "' added successfully!");
        $('#candidateMessage').html("<p style='color: green;'><i class='fas fa-check-circle me-2'></i>Candidate '" + nameCandidate + "' added successfully!</p>");
        $('#name').val('');
        $('#party').val('');
        
        // Reload candidates
        setTimeout(function() {
          App.loadCandidates();
        }, 2000);
        
      }).catch(function(error) {
        console.error("Error adding candidate:", error);
        alert("Error adding candidate: " + error.message);
        $('#candidateMessage').html("<p style='color: red;'><i class='fas fa-exclamation-circle me-2'></i>Error: " + error.message + "</p>");
      });
    });

    // Add Date Event
    $('#addDate').off('click').on('click', function() {
      var startDateValue = document.getElementById("startDate").value;
      var endDateValue = document.getElementById("endDate").value;
      
      if (!startDateValue || !endDateValue) {
        alert("Please select both start and end dates");
        return;
      }
      
      var startDate = Math.floor(Date.parse(startDateValue) / 1000);
      var endDate = Math.floor(Date.parse(endDateValue) / 1000);
      
      if (endDate <= startDate) {
        alert("End date must be after start date");
        return;
      }
      
      console.log("Setting dates:", startDate, endDate);
      
      App.contract.setDates(startDate, endDate).then(function(result) {
        console.log("Dates set:", result);
        alert("Voting dates set successfully!");
        $('#dateMessage').html("<p style='color: green;'><i class='fas fa-check-circle me-2'></i>Voting dates set successfully!</p>");
        App.loadDates();
      }).catch(function(error) {
        console.error("Error setting dates:", error);
        alert("Error setting dates: " + error.message);
        $('#dateMessage').html("<p style='color: red;'><i class='fas fa-exclamation-circle me-2'></i>Error: " + error.message + "</p>");
      });
    });

    // Declare Result Event
    $('#declareResult').off('click').on('click', function() {
      console.log("Declare result button clicked");
      
      // First check if there are candidates
      App.contract.getCountCandidates().then(function(countCandidates) {
        console.log("Candidates count:", countCandidates.toNumber());
        
        if (countCandidates.toNumber() === 0) {
          alert("Cannot declare results: No candidates have been added yet!");
          return;
        }
        
        // Check if results are already published
        return App.contract.areResultsPublished();
      }).then(function(alreadyPublished) {
        console.log("Results already published:", alreadyPublished);
        
        if (alreadyPublished) {
          alert("Results have already been declared!");
          return;
        }
        
        if (!confirm("Are you sure you want to declare the election results? This will show the winner to all voters.")) {
          return;
        }
        
        console.log("Declaring results...");
        $("#resultMessage").html("<p style='color: blue;'>⏳ Declaring results...</p>");
        
        return App.contract.declareResults();
      }).then(function(result) {
        if (result) {
          console.log("Results declared:", result);
          alert("Election results declared successfully! Voters can now see the winner.");
          $("#resultMessage").html("<p style='color: green;'>✅ Results have been declared!</p>");
        }
      }).catch(function(error) {
        console.error("Error declaring results:", error);
        
        let errorMessage = "Unknown error";
        if (error.message.includes("No candidates available")) {
          errorMessage = "No candidates have been added yet";
        } else if (error.message.includes("Results already published")) {
          errorMessage = "Results have already been declared";
        } else {
          errorMessage = error.message;
        }
        
        alert("Error declaring results: " + errorMessage);
        $("#resultMessage").html("<p style='color: red;'>❌ Error: " + errorMessage + "</p>");
      });
    });

    // Start New Election Event
    $('#startNewElection').off('click').on('click', function() {
      if (!confirm("Are you sure you want to start a NEW ELECTION? This will:\n\n• Clear all candidates\n• Reset all votes\n• Clear voting dates\n• Reset results\n\nThis action cannot be undone!")) {
        return;
      }
      
      if (!confirm("FINAL WARNING: This will permanently delete all current election data. Are you absolutely sure?")) {
        return;
      }
      
      console.log("Starting new election...");
      $("#newElectionMessage").html("<p style='color: blue;'>⏳ Starting new election...</p>");
      
      App.contract.startNewElection().then(function(result) {
        console.log("New election started:", result);
        alert("New election started successfully! You can now add new candidates.");
        $("#newElectionMessage").html("<p style='color: green;'>✅ New election started! Ready for new candidates.</p>");
        
        // Refresh the page to show clean state
        setTimeout(function() {
          window.location.reload();
        }, 2000);
        
      }).catch(function(error) {
        console.error("Error starting new election:", error);
        alert("Error starting new election: " + error.message);
        $("#newElectionMessage").html("<p style='color: red;'>❌ Error starting new election</p>");
      });
    });
  },

  vote: function() {
    console.log("Vote function called");
    
    var candidateID = $("input[name='candidate']:checked").val();
    if (!candidateID) {
      $("#msg").html("<p style='color: red;'>Please select a candidate first.</p>");
      return;
    }
    
    console.log("Voting for candidate:", candidateID);
    $("#msg").html("<p style='color: blue;'>Processing your vote...</p>");
    $("#voteButton").attr("disabled", true);
    
    App.contract.vote(parseInt(candidateID)).then(function(result) {
      console.log("Vote successful:", result);
      $("#msg").html("<p style='color: green;'>Vote cast successfully!</p>");
      
      setTimeout(function() {
        window.location.reload();
      }, 2000);
      
    }).catch(function(err) {
      console.error("Vote error:", err);
      $("#voteButton").attr("disabled", false);
      $("#msg").html("<p style='color: red;'>Error: " + err.message + "</p>");
    });
  }
}

window.addEventListener("load", function() {
  if (typeof web3 !== "undefined") {
    console.warn("Using web3 detected from external source like Metamask")
    window.eth = new Web3(window.ethereum)
  } else {
    console.warn("No web3 detected. Falling back to http://localhost:9545. You should remove this fallback when you deploy live, as it's inherently insecure. Consider switching to Metamask for deployment. More info here: http://truffleframework.com/tutorials/truffle-and-metamask")
    window.eth = new Web3(new Web3.providers.HttpProvider("http://127.0.0.1:9545"))
  }
  window.App.eventStart()
})

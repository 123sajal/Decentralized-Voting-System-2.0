# Decentralized-Voting-System-2.0

#### The Decentralized Voting System using Ethereum Blockchain is a secure and transparent solution for conducting elections. Leveraging Ethereum's blockchain technology, this system ensures tamper-proof voting records, enabling users to cast their votes remotely while maintaining anonymity and preventing fraud. Explore this innovative project for trustworthy and decentralized voting processes.
 
#### For more details checkout [Project Report](https://github.com/123sajal/Decentralized-Voting-System_2.O/blob/main/Project%20Report%20github.pdf).

## Features
- Implements JWT for secure voter authentication and authorization.
- Utilizes Ethereum blockchain for tamper-proof and transparent voting records.
- Removes the need for intermediaries, ensuring a trustless voting process.
- Admin panel to manage candidates, set voting dates, and monitor results.
- Intuitive UI for voters to cast votes and view candidate information.

## Requirements
- Node.js (version 18.14.0)
- Metamask
- Python (version 3.9)
- FastAPI
- MySQL Database (port 3306)

## Installation

1. Open a terminal.

2. Clone the repository:

        git clone https://github.com/123sajal/Decentralized-Voting-System_2.O.git

3. Download and install [Ganache](https://trufflesuite.com/ganache/).

4. Create a workspace named **development** in Ganache, then add `truffle-config.js` by clicking **ADD PROJECT**.

5. Download [Metamask](https://metamask.io/download/) extension for the browser.

6. Create a wallet (if you don’t have one) and import accounts from Ganache.

7. Add network to Metamask:  
   - Network name: Localhost 7575  
   - RPC URL: http://localhost:7545  
   - Chain ID: 1337  
   - Currency symbol: ETH

8. Open MySQL and create a database named **voter_db**.  

9. Create a table named **voters**:

```sql
CREATE TABLE voters (
  voter_id VARCHAR(36) PRIMARY KEY NOT NULL,
  role ENUM('admin', 'user') NOT NULL,
  password VARCHAR(255) NOT NULL
);

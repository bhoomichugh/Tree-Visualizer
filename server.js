// server.js
const express = require('express');
const cors = require('cors');
const { processData } = require('./logic');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const USER_ID = 'bhoomi0105';       // ← CHANGE THIS
const EMAIL = 'bhoomi0105.be23@chitkara.edu.in'; // ← CHANGE THIS  
const ROLL = '2310991431';                    // ← CHANGE THIS

app.post('/bfhl', (req, res) => {
  try {
    const { data } = req.body;
    if (!Array.isArray(data)) {
      return res.status(400).json({ error: 'data must be an array' });
    }

    const result = processData(data);

    res.json({
      user_id: USER_ID,
      email_id: EMAIL,
      college_roll_number: ROLL,
      ...result
    });
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
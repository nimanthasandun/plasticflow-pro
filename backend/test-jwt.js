const jwt = require('jsonwebtoken');
require('dotenv').config();

const secret = process.env.JWT_SECRET;
const id = 1;
const role = 'admin';

const token = jwt.sign({ id, role }, secret, { expiresIn: '1h' });
console.log('Token:', token);

try {
    const decoded = jwt.verify(token, secret);
    console.log('Decoded:', decoded);
    if (decoded.id === id) {
        console.log('Verification Success!');
    } else {
        console.log('ID Mismatch!');
    }
} catch (err) {
    console.error('Verification Failed:', err.message);
}

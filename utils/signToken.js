const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

// sign the token
// fp = fingerprint of the browser, machine and origin that logged in (bonus: token behaviour)
const signToken = (id, role, fp) =>{
    return jwt.sign({id, role, fp}, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN
    })
}

module.exports = signToken

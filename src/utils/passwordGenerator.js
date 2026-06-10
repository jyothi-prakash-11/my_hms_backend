
const { customAlphabet } = require('nanoid');
const nanoid = customAlphabet(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
    5
);

const generatePassword = () => {
    const password = nanoid();
    return password;
}
module.exports = {generatePassword};
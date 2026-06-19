const { customAlphabet } = require('nanoid');
const nanoid = customAlphabet(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
    5
);

const generateHealthrecordId = ()=>{
    const id = nanoid();
    return 'HR'+id;
}
module.exports = generateHealthrecordId;
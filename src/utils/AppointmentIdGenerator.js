const { customAlphabet } = require('nanoid');
const nanoid = customAlphabet(
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
    5
);

const generateAppointmentId = ()=>{
    const id = nanoid();
    return 'APT'+id;
}
module.exports = generateAppointmentId;
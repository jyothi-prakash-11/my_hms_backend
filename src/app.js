const express = require('express');
const morgan = require('morgan');
const connectDB = require('../src/config/dbConfig');
const seedData = require('./utils/seedData');
const seedAdmin = require('./utils/seedAdmin');
const userRoute = require('./routes/user.route');
const authRoute = require('./routes/auth.route');
const doctorUser = require('./routes/doctor.route');
const patientRouter = require('./routes/patient.route');
const metaRoute = require('./routes/metadata.routes');
const joinusRoute = require('./routes/joinus.route');
const employeeRoute = require('./routes/employee.route');
const dashboardRoute = require('./routes/dashboard.route');
const appointmentRoute = require('./routes/appointments.route');
const healthrecordRoute = require('./routes/healthrecord.route');
const errorHandler = require('./middlewares/errorHandler.middleware');
const jwtAuth = require('./middlewares/jwtAuth.middleware');
const cors = require('cors');
const { seedNavigationData } = require('./utils/SeedNavData');
connectDB();
seedNavigationData();
seedData();
seedAdmin();
const app = express();
//middlewares
app.use(express.json());
app.use(morgan("dev"));
app.use(cors());

app.use('/api/auth', authRoute);
app.use('/api/meta', metaRoute);
app.use('/api/approvals', joinusRoute);
app.use('/api/patients', patientRouter);
app.use(jwtAuth);
app.use('/api/appointments', appointmentRoute);
app.use('/api/dashboard', dashboardRoute);
app.use('/api/employees', employeeRoute);
app.use('/api/users', userRoute);
app.use('/api/doctors', doctorUser);
app.use('/api/healthrecords', healthrecordRoute)
app.get('/', (req, res) => {
    console.log('hey i am working');
});
app.use(errorHandler);
module.exports = app;
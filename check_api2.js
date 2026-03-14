const http = require('http');

// Setup standard 30 day window just like frontend
const thirtyDaysAgo = new Date();
thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
const startDate = thirtyDaysAgo.toISOString().split('T')[0];
const endDate = new Date().toISOString().split('T')[0];

const qs = `?startDate=${startDate}&endDate=${endDate}&dateType=expectedDate`;

const options = {
  hostname: 'localhost',
  port: 3000,
  path: `/api/inbound/history${qs}`,
  method: 'GET',
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    console.log('Inbound History WITH DATES:', data);
  });
});
req.end();

const qsOut = `?startDate=${startDate}&endDate=${endDate}&dateType=requestedDate`;
const optionsOut = {
  hostname: 'localhost',
  port: 3000,
  path: `/api/outbound/history${qsOut}`,
  method: 'GET',
};

const reqOut = http.request(optionsOut, (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    console.log('Outbound History WITH DATES:', data);
  });
});
reqOut.end();

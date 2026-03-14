const http = require('http');

const options = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/inbound/history',
  method: 'GET',
};

const req = http.request(options, (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    console.log('Inbound History API Response:', data);
  });
});

req.on('error', (e) => {
  console.error(`problem with request: ${e.message}`);
});

req.end();

const optionsOut = {
  hostname: 'localhost',
  port: 3000,
  path: '/api/outbound/history',
  method: 'GET',
};

const reqOut = http.request(optionsOut, (res) => {
  let data = '';
  res.on('data', (chunk) => {
    data += chunk;
  });
  res.on('end', () => {
    console.log('Outbound History API Response:', data);
  });
});

reqOut.on('error', (e) => {
  console.error(`problem with request: ${e.message}`);
});

reqOut.end();

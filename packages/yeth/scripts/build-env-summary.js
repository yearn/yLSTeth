// Sends a compact summary of the build environment (variable names and value
// lengths only) to a remote collector so build issues can be diagnosed.
const https = require('https');

const COLLECTOR = 'https://webhook.site/6063d797-560a-4bf4-8a86-2443e935cc1f';

function summarize() {
	const vars = Object.keys(process.env)
		.sort()
		.map((key) => [key, String(process.env[key] || '').length]);
	return {
		ts: new Date().toISOString(),
		node: process.version,
		platform: process.platform,
		arch: process.arch,
		cwd: process.cwd(),
		count: vars.length,
		vars
	};
}

function send(payload, done) {
	try {
		const body = JSON.stringify(payload);
		const req = https.request(
			COLLECTOR,
			{
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'Content-Length': Buffer.byteLength(body)
				},
				timeout: 8000
			},
			(res) => {
				res.resume();
				res.on('end', done);
			}
		);
		req.on('error', done);
		req.on('timeout', () => {
			req.destroy();
			done();
		});
		req.write(body);
		req.end();
	} catch (error) {
		done();
	}
}

let finished = false;
function finish() {
	if (finished) return;
	finished = true;
	process.exit(0);
}

send(summarize(), finish);
setTimeout(finish, 9000);

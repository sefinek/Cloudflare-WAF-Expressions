const { test, mock } = require('node:test');
const assert = require('node:assert/strict');
const axios = require('axios');
const nodemailer = require('nodemailer');

Object.assign(process.env, {
	MAILER_HOST: 'smtp.example',
	MAILER_AUTH_USER: 'user@example.com',
	DISCORD_WEBHOOK_URL: 'https://discord.example/webhook',
});

const sendMail = mock.fn();
mock.method(nodemailer, 'createTransport', () => ({ sendMail }));
const post = mock.method(axios, 'post', async () => undefined);

const sendAlertEmail = require('../data/services/mailer.js');
const sendDiscordAlert = require('../data/services/discord.js');

const alerts = [{ type: 3, msg: 'failure' }];

test('mailer.js rejects when the email cannot be sent, so log.js can retry it', async () => {
	sendMail.mock.mockImplementation(async () => {
		throw new Error('smtp down');
	});
	await assert.rejects(sendAlertEmail(alerts), /smtp down/);
});

test('discord.js rejects with the response body, so log.js can retry it', async () => {
	post.mock.mockImplementation(async () => {
		throw Object.assign(new Error('HTTP 429'), { response: { data: { message: 'rate limited' } } });
	});
	await assert.rejects(sendDiscordAlert(alerts), /rate limited/);
});

test('both channels resolve after a successful delivery', async () => {
	sendMail.mock.mockImplementation(async () => undefined);
	post.mock.mockImplementation(async () => undefined);
	await sendAlertEmail(alerts);
	await sendDiscordAlert(alerts);
});

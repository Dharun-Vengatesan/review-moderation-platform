const { describe, test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_node_suite_32chars';
process.env.JWT_EXPIRES_IN = '1h';
process.env.MODERATOR_NAME = 'Test Moderator';
process.env.MODERATOR_EMAIL = 'mod@example.com';
process.env.MODERATOR_PASSWORD = 'ModPassword123!';

const app = require('../src/app');
const { connectDB } = require('../src/config/db');
const { seedModerator } = require('../src/config/seedModerator');
const Review = require('../src/models/Review');
const User = require('../src/models/User');

let mongod;

async function registerUser(name, email, password = 'Password123!') {
  return request(app)
    .post('/api/auth/register')
    .send({ name, email, password, role: 'MODERATOR' });
}

describe('FSD-04 Review Moderation Platform Backend', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri());
    await seedModerator();
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) {
      await mongod.stop();
    }
  });

  beforeEach(async () => {
    await Review.deleteMany({});
    await User.deleteMany({ role: { $ne: 'MODERATOR' } });
  });

  test('GET /api/health confirms active MongoDB connection', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { status: 'ok', database: 'connected' });
  });

  test('Registration forces USER role, prevents duplicate email, and validates JWT auth', async () => {
    const regRes = await registerUser('Alice', 'alice@example.com');
    assert.equal(regRes.status, 201);
    assert.equal(regRes.body.user.role, 'USER');
    assert.ok(regRes.body.token);

    const dupRes = await registerUser('Alice Two', 'alice@example.com');
    assert.equal(dupRes.status, 409);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${regRes.body.token}`);
    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.user.email, 'alice@example.com');

    const unauthRes = await request(app).get('/api/reviews/my');
    assert.equal(unauthRes.status, 401);

    const badTokenRes = await request(app)
      .get('/api/reviews/my')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(badTokenRes.status, 401);
  });

  test('RBAC blocks USER from moderator routes and MODERATOR from user review submission', async () => {
    const userRes = await registerUser('Bob', 'bob@example.com');
    const userToken = userRes.body.token;

    const modLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'mod@example.com', password: 'ModPassword123!' });
    assert.equal(modLogin.status, 200);
    assert.equal(modLogin.body.user.role, 'MODERATOR');
    const modToken = modLogin.body.token;

    const userToModGet = await request(app)
      .get('/api/moderator/reviews')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(userToModGet.status, 403);

    const fakeId = new mongoose.Types.ObjectId().toString();
    const userToModPatch = await request(app)
      .patch(`/api/moderator/reviews/${fakeId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ status: 'APPROVED' });
    assert.equal(userToModPatch.status, 403);

    const modToUserPost = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${modToken}`)
      .send({ itemName: 'Laptop', rating: 5, comment: 'Great build quality!' });
    assert.equal(modToUserPost.status, 403);
  });

  test('Critical Rule: blocks duplicate reviews by same user for same item (case/whitespace normalized) while allowing other users', async () => {
    const aliceRes = await registerUser('Alice', 'alice@example.com');
    const bobRes = await registerUser('Bob', 'bob@example.com');

    const first = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceRes.body.token}`)
      .send({ itemName: 'Sony WH-1000XM5', rating: 5, comment: 'Outstanding noise cancellation.' });
    assert.equal(first.status, 201);
    assert.equal(first.body.review.status, 'PENDING');

    const duplicateVariant = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceRes.body.token}`)
      .send({ itemName: '  sony   wh-1000xm5 ', rating: 3, comment: 'Trying duplicate submission.' });
    assert.equal(duplicateVariant.status, 409);

    const otherUserReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${bobRes.body.token}`)
      .send({ itemName: 'Sony WH-1000XM5', rating: 4, comment: 'Very comfortable headphones.' });
    assert.equal(otherUserReview.status, 201);

    const countInDb = await Review.countDocuments({});
    assert.equal(countInDb, 2);
  });

  test('Moderation workflow updates DB state and reflects dynamically in user reviews', async () => {
    const aliceRes = await registerUser('Alice', 'alice@example.com');
    const aliceToken = aliceRes.body.token;

    const r1 = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ itemName: 'Mechanical Keyboard', rating: 5, comment: 'Tactile switches feel crisp.' });
    const r2 = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ itemName: 'USB-C Hub', rating: 2, comment: 'Gets warm quickly.' });

    const modLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'mod@example.com', password: 'ModPassword123!' });
    const modToken = modLogin.body.token;

    const pendingList = await request(app)
      .get('/api/moderator/reviews?status=PENDING')
      .set('Authorization', `Bearer ${modToken}`);
    assert.equal(pendingList.status, 200);
    assert.equal(pendingList.body.reviews.length, 2);

    const approveRes = await request(app)
      .patch(`/api/moderator/reviews/${r1.body.review._id}`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ status: 'APPROVED', moderationNote: 'Verified genuine review.' });
    assert.equal(approveRes.status, 200);
    assert.equal(approveRes.body.review.status, 'APPROVED');

    const rejectRes = await request(app)
      .patch(`/api/moderator/reviews/${r2.body.review._id}`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ status: 'REJECTED', moderationNote: 'Needs more detail.' });
    assert.equal(rejectRes.status, 200);
    assert.equal(rejectRes.body.review.status, 'REJECTED');

    const myReviewsRes = await request(app)
      .get('/api/reviews/my')
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(myReviewsRes.status, 200);

    const statusesByItem = Object.fromEntries(
      myReviewsRes.body.reviews.map((rev) => [rev.itemName, rev.status])
    );
    assert.equal(statusesByItem['Mechanical Keyboard'], 'APPROVED');
    assert.equal(statusesByItem['USB-C Hub'], 'REJECTED');
  });

  test('Rejects invalid ratings and invalid moderation status values', async () => {
    const aliceRes = await registerUser('Alice', 'alice@example.com');
    const badRating = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceRes.body.token}`)
      .send({ itemName: 'Monitor', rating: 6, comment: 'Invalid rating value.' });
    assert.equal(badRating.status, 400);

    const valid = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceRes.body.token}`)
      .send({ itemName: 'Monitor', rating: 4, comment: 'Sharp IPS panel.' });

    const modLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'mod@example.com', password: 'ModPassword123!' });

    const badDecision = await request(app)
      .patch(`/api/moderator/reviews/${valid.body.review._id}`)
      .set('Authorization', `Bearer ${modLogin.body.token}`)
      .send({ status: 'PUBLISHED' });
    assert.equal(badDecision.status, 400);
  });

  test('GET /api-docs/ serves Swagger UI documentation', async () => {
    const res = await request(app).get('/api-docs/');
    assert.equal(res.status, 200);
    assert.ok(res.text.includes('Swagger UI'));
  });

  test('Forgot & Reset Password resets USER password with single-use token and never exposes MODERATOR token', async () => {
    await registerUser('Reset User', 'resetuser@example.com', 'OldPass123!');

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'resetuser@example.com' });
    assert.equal(forgotRes.status, 200);
    assert.ok(forgotRes.body.resetToken);

    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: forgotRes.body.resetToken, newPassword: 'NewPass456!' });
    assert.equal(resetRes.status, 200);

    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'resetuser@example.com', password: 'OldPass123!' });
    assert.equal(oldLogin.status, 401);

    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'resetuser@example.com', password: 'NewPass456!' });
    assert.equal(newLogin.status, 200);
    assert.ok(newLogin.body.token);

    const reuseRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: forgotRes.body.resetToken, newPassword: 'AnotherPass789!' });
    assert.equal(reuseRes.status, 400);

    const modForgot = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'mod@example.com' });
    assert.equal(modForgot.status, 200);
    assert.equal(modForgot.body.resetToken, undefined);
  });

  test('Security defenses: revokes old JWTs on password reset, blocks NoSQL injection, alg:none JWT, HPP arrays, and hides X-Powered-By', async () => {
    const reg = await registerUser('Sec User', 'secuser@example.com', 'SecPass123!');
    const oldToken = reg.body.token;

    const health = await request(app).get('/api/health');
    assert.equal(health.headers['x-powered-by'], undefined);
    assert.equal(health.headers['x-content-type-options'], 'nosniff');

    const nosqlLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: { $ne: '' }, password: { $ne: '' } });
    assert.equal(nosqlLogin.status, 400);

    const headerB64 = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payloadB64 = Buffer.from(
      JSON.stringify({ sub: reg.body.user.id, role: 'MODERATOR', tv: 0 })
    ).toString('base64url');
    const algNoneRes = await request(app)
      .get('/api/moderator/reviews')
      .set('Authorization', `Bearer ${headerB64}.${payloadB64}.`);
    assert.equal(algNoneRes.status, 401);

    const modLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'mod@example.com', password: 'ModPassword123!' });
    const hppRes = await request(app)
      .get('/api/moderator/reviews?status=PENDING&status=APPROVED')
      .set('Authorization', `Bearer ${modLogin.body.token}`);
    assert.equal(hppRes.status, 400);

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'secuser@example.com' });
    await request(app)
      .post('/api/auth/reset-password')
      .send({ token: forgotRes.body.resetToken, newPassword: 'NewSecPass456!' });

    const oldTokenAfterReset = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${oldToken}`);
    assert.equal(oldTokenAfterReset.status, 401);

    const prevEnv = process.env.NODE_ENV;
    const prevDemo = process.env.ALLOW_DEMO_RESET_TOKEN;
    process.env.NODE_ENV = 'production';
    process.env.ALLOW_DEMO_RESET_TOKEN = 'false';
    const prodForgot = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'secuser@example.com' });
    process.env.NODE_ENV = prevEnv;
    process.env.ALLOW_DEMO_RESET_TOKEN = prevDemo;

    assert.equal(prodForgot.status, 200);
    assert.equal(prodForgot.body.resetToken, undefined);

    // 7. Auth brute-force rate limiter enforces 429 Too Many Requests
    process.env.ENABLE_RATE_LIMIT_TEST = 'true';
    try {
      let lastStatus = 0;
      for (let i = 0; i < 16; i += 1) {
        const res = await request(app)
          .post('/api/auth/login')
          .set('X-Forwarded-For', '203.0.113.99')
          .send({ email: 'missing@example.com', password: 'WrongPassword1!' });
        lastStatus = res.status;
      }
      assert.equal(lastStatus, 429);
    } finally {
      delete process.env.ENABLE_RATE_LIMIT_TEST;
    }
  });
});

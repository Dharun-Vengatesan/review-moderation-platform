const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_for_jest_suite_32chars';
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

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await connectDB(mongod.getUri());
  await seedModerator();
}, 120000);

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

beforeEach(async () => {
  await Review.deleteMany({});
  await User.deleteMany({ role: { $ne: 'MODERATOR' } });
});

async function registerUser(name, email, password = 'Password123!') {
  return request(app)
    .post('/api/auth/register')
    .send({ name, email, password, role: 'MODERATOR' });
}

describe('FSD-04 Review Moderation Platform Backend', () => {
  test('GET /api/health confirms active MongoDB connection', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
  });

  test('Registration forces USER role, prevents duplicate email, and validates JWT auth', async () => {
    const regRes = await registerUser('Alice', 'alice@example.com');
    expect(regRes.status).toBe(201);
    expect(regRes.body.user.role).toBe('USER');
    expect(regRes.body.token).toBeTruthy();

    const dupRes = await registerUser('Alice Two', 'alice@example.com');
    expect(dupRes.status).toBe(409);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${regRes.body.token}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe('alice@example.com');

    const unauthRes = await request(app).get('/api/reviews/my');
    expect(unauthRes.status).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/reviews/my')
      .set('Authorization', 'Bearer invalid.jwt.token');
    expect(badTokenRes.status).toBe(401);
  });

  test('RBAC blocks USER from moderator routes and MODERATOR from user review submission', async () => {
    const userRes = await registerUser('Bob', 'bob@example.com');
    const userToken = userRes.body.token;

    const modLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'mod@example.com', password: 'ModPassword123!' });
    expect(modLogin.status).toBe(200);
    expect(modLogin.body.user.role).toBe('MODERATOR');
    const modToken = modLogin.body.token;

    const userToModGet = await request(app)
      .get('/api/moderator/reviews')
      .set('Authorization', `Bearer ${userToken}`);
    expect(userToModGet.status).toBe(403);

    const fakeId = new mongoose.Types.ObjectId().toString();
    const userToModPatch = await request(app)
      .patch(`/api/moderator/reviews/${fakeId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ status: 'APPROVED' });
    expect(userToModPatch.status).toBe(403);

    const modToUserPost = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${modToken}`)
      .send({ itemName: 'Laptop', rating: 5, comment: 'Great build quality!' });
    expect(modToUserPost.status).toBe(403);
  });

  test('Critical Rule: blocks duplicate reviews by same user for same item (case/whitespace normalized) while allowing other users', async () => {
    const aliceRes = await registerUser('Alice', 'alice@example.com');
    const bobRes = await registerUser('Bob', 'bob@example.com');

    const first = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceRes.body.token}`)
      .send({ itemName: 'Sony WH-1000XM5', rating: 5, comment: 'Outstanding noise cancellation.' });
    expect(first.status).toBe(201);
    expect(first.body.review.status).toBe('PENDING');

    const duplicateVariant = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceRes.body.token}`)
      .send({ itemName: '  sony   wh-1000xm5 ', rating: 3, comment: 'Trying duplicate submission.' });
    expect(duplicateVariant.status).toBe(409);

    const otherUserReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${bobRes.body.token}`)
      .send({ itemName: 'Sony WH-1000XM5', rating: 4, comment: 'Very comfortable headphones.' });
    expect(otherUserReview.status).toBe(201);

    const countInDb = await Review.countDocuments({});
    expect(countInDb).toBe(2);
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
    expect(pendingList.status).toBe(200);
    expect(pendingList.body.reviews).toHaveLength(2);

    const approveRes = await request(app)
      .patch(`/api/moderator/reviews/${r1.body.review._id}`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ status: 'APPROVED', moderationNote: 'Verified genuine review.' });
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.review.status).toBe('APPROVED');

    const rejectRes = await request(app)
      .patch(`/api/moderator/reviews/${r2.body.review._id}`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ status: 'REJECTED', moderationNote: 'Needs more detail.' });
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.review.status).toBe('REJECTED');

    const myReviewsRes = await request(app)
      .get('/api/reviews/my')
      .set('Authorization', `Bearer ${aliceToken}`);
    expect(myReviewsRes.status).toBe(200);

    const statusesByItem = Object.fromEntries(
      myReviewsRes.body.reviews.map((rev) => [rev.itemName, rev.status])
    );
    expect(statusesByItem['Mechanical Keyboard']).toBe('APPROVED');
    expect(statusesByItem['USB-C Hub']).toBe('REJECTED');
  });

  test('Rejects invalid ratings and invalid moderation status values', async () => {
    const aliceRes = await registerUser('Alice', 'alice@example.com');
    const badRating = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${aliceRes.body.token}`)
      .send({ itemName: 'Monitor', rating: 6, comment: 'Invalid rating value.' });
    expect(badRating.status).toBe(400);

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
    expect(badDecision.status).toBe(400);
  });

  test('GET /api-docs/ serves Swagger UI documentation', async () => {
    const res = await request(app).get('/api-docs/');
    expect(res.status).toBe(200);
    expect(res.text).toContain('Swagger UI');
  });

  test('Forgot & Reset Password resets USER password with single-use token and never exposes MODERATOR token', async () => {
    await registerUser('Reset User', 'resetuser@example.com', 'OldPass123!');

    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'resetuser@example.com' });
    expect(forgotRes.status).toBe(200);
    expect(forgotRes.body.resetToken).toBeTruthy();

    const resetRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: forgotRes.body.resetToken, newPassword: 'NewPass456!' });
    expect(resetRes.status).toBe(200);

    const oldLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'resetuser@example.com', password: 'OldPass123!' });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'resetuser@example.com', password: 'NewPass456!' });
    expect(newLogin.status).toBe(200);
    expect(newLogin.body.token).toBeTruthy();

    const reuseRes = await request(app)
      .post('/api/auth/reset-password')
      .send({ token: forgotRes.body.resetToken, newPassword: 'AnotherPass789!' });
    expect(reuseRes.status).toBe(400);

    const modForgot = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'mod@example.com' });
    expect(modForgot.status).toBe(200);
    expect(modForgot.body.resetToken).toBeUndefined();
  });
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import request from "supertest";
import { createApp } from "../src/app";
import { createFakeRepositories } from "./helpers/fakes";

const longContent =
  "This article contains more than fifty characters so it can pass validation and behave like a real news story.";

function testApp() {
  const repositories = createFakeRepositories();
  const app = createApp({
    repositories,
    config: {
      jwtSecret: "test-secret",
      jwtExpiresIn: "24h"
    }
  });

  return { app, repositories };
}

async function signup(app: ReturnType<typeof createApp>, role: "author" | "reader", email: string) {
  const response = await request(app)
    .post("/auth/signup")
    .send({
      name: role === "author" ? "Ada Author" : "Rita Reader",
      email,
      password: "Strong1!",
      role
    })
    .expect(201);

  return response.body.Object as { token: string; user: { id: string } };
}

describe("Afrolink News API", () => {
  it("validates signup input and rejects duplicate emails", async () => {
    const { app } = testApp();

    await request(app)
      .post("/auth/signup")
      .send({ name: "Ada1", email: "bad-email", password: "weak", role: "author" })
      .expect(400);

    await signup(app, "author", "ada@example.com");
    const duplicate = await request(app)
      .post("/auth/signup")
      .send({ name: "Ada Author", email: "ada@example.com", password: "Strong1!", role: "author" })
      .expect(409);

    assert.equal(duplicate.body.Success, false);
    assert.deepEqual(duplicate.body.Errors, ["Duplicate email address"]);
  });

  it("logs in with valid credentials and returns a JWT", async () => {
    const { app } = testApp();
    await signup(app, "reader", "reader@example.com");

    const response = await request(app)
      .post("/auth/login")
      .send({ email: "reader@example.com", password: "Strong1!" })
      .expect(200);

    assert.equal(response.body.Success, true);
    assert.equal(typeof response.body.Object.token, "string");
  });

  it("enforces author-only article lifecycle and ownership", async () => {
    const { app } = testApp();
    const author = await signup(app, "author", "author@example.com");
    const otherAuthor = await signup(app, "author", "other@example.com");
    const reader = await signup(app, "reader", "reader@example.com");

    await request(app)
      .post("/articles")
      .set("Authorization", `Bearer ${reader.token}`)
      .send({ title: "Blocked", content: longContent, category: "Tech", status: "Published" })
      .expect(403);

    const created = await request(app)
      .post("/articles")
      .set("Authorization", `Bearer ${author.token}`)
      .send({ title: "Original title", content: longContent, category: "Tech", status: "Published" })
      .expect(201);

    const articleId = created.body.Object.id;

    await request(app)
      .put(`/articles/${articleId}`)
      .set("Authorization", `Bearer ${otherAuthor.token}`)
      .send({ title: "Stolen title" })
      .expect(403);

    const updated = await request(app)
      .put(`/articles/${articleId}`)
      .set("Authorization", `Bearer ${author.token}`)
      .send({ title: "Updated title" })
      .expect(200);

    assert.equal(updated.body.Object.title, "Updated title");

    const mine = await request(app).get("/articles/me").set("Authorization", `Bearer ${author.token}`).expect(200);
    assert.equal(mine.body.TotalSize, 1);

    await request(app).delete(`/articles/${articleId}`).set("Authorization", `Bearer ${author.token}`).expect(200);

    const publicList = await request(app).get("/articles").expect(200);
    assert.equal(publicList.body.TotalSize, 0);
  });

  it("returns a filtered public feed and tracks successful reads without blocking the response", async () => {
    const { app, repositories } = testApp();
    const author = await signup(app, "author", "author@example.com");
    const reader = await signup(app, "reader", "reader@example.com");

    const created = await request(app)
      .post("/articles")
      .set("Authorization", `Bearer ${author.token}`)
      .send({ title: "A serious tech headline", content: longContent, category: "Tech", status: "Published" })
      .expect(201);

    const articleId = created.body.Object.id;

    const feed = await request(app).get("/articles").query({ category: "Tech", q: "headline" }).expect(200);
    assert.equal(feed.body.TotalSize, 1);
    assert.equal(feed.body.Object[0].id, articleId);

    const detail = await request(app).get(`/articles/${articleId}`).set("Authorization", `Bearer ${reader.token}`).expect(200);
    assert.equal(detail.body.Object.id, articleId);

    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.equal(repositories.reads.logs.length, 1);

    await request(app).get(`/articles/${articleId}`).set("Authorization", `Bearer ${reader.token}`).expect(200);
    await new Promise((resolve) => setTimeout(resolve, 5));
    assert.equal(repositories.reads.logs.length, 1, "rapid refreshes from the same reader are rate-limited");
  });

  it("returns a friendly message when a soft-deleted article is requested", async () => {
    const { app } = testApp();
    const author = await signup(app, "author", "author@example.com");
    const created = await request(app)
      .post("/articles")
      .set("Authorization", `Bearer ${author.token}`)
      .send({ title: "Temporary story", content: longContent, category: "Health", status: "Published" });

    const articleId = created.body.Object.id;
    await request(app).delete(`/articles/${articleId}`).set("Authorization", `Bearer ${author.token}`).expect(200);

    const response = await request(app).get(`/articles/${articleId}`).expect(404);
    assert.equal(response.body.Message, "News article no longer available");
  });

  it("returns author dashboard totals", async () => {
    const { app, repositories } = testApp();
    const author = await signup(app, "author", "author@example.com");
    const created = await request(app)
      .post("/articles")
      .set("Authorization", `Bearer ${author.token}`)
      .send({ title: "Dashboard story", content: longContent, category: "Politics", status: "Published" });

    repositories.articles.dailyTotals.set(created.body.Object.id, 12);

    const dashboard = await request(app).get("/author/dashboard").set("Authorization", `Bearer ${author.token}`).expect(200);
    assert.equal(dashboard.body.Object[0].totalViews, 12);
  });
});

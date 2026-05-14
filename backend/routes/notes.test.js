const request = require("supertest");
const express = require("express");
const notesRouter = require("./notes");
const Note = require("../models/Notes");
const fetchUser = require("../middleware/fetchUser");

// Mock dependencies
jest.mock("../models/Notes");
jest.mock("../middleware/fetchUser");

// Create a test app
const app = express();
app.use(express.json());
app.use("/api/notes", notesRouter);

describe("Notes Routes", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("GET /fetchallnotes", () => {
    it("should fetch all notes for authenticated user", async () => {
      const userId = "user123";
      const mockNotes = [
        {
          _id: "note1",
          title: "Test Note 1",
          description: "Description 1",
          tag: "important",
          user: userId,
        },
        {
          _id: "note2",
          title: "Test Note 2",
          description: "Description 2",
          tag: "work",
          user: userId,
        },
      ];

      // Mock middleware
      fetchUser.mockImplementation((req, res, next) => {
        req.user = { id: userId };
        next();
      });

      // Mock database query
      Note.find.mockResolvedValue(mockNotes);

      const response = await request(app).get("/api/notes/fetchallnotes");

      expect(response.status).toBe(200);
      expect(response.body).toEqual(mockNotes);
      expect(Note.find).toHaveBeenCalledWith({ user: userId });
    });

    it("should return empty array when user has no notes", async () => {
      const userId = "user123";
      fetchUser.mockImplementation((req, res, next) => {
        req.user = { id: userId };
        next();
      });

      Note.find.mockResolvedValue([]);

      const response = await request(app).get("/api/notes/fetchallnotes");

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });

    it("should return 500 error when database query fails", async () => {
      const userId = "user123";
      fetchUser.mockImplementation((req, res, next) => {
        req.user = { id: userId };
        next();
      });

      const dbError = new Error("Database connection failed");
      Note.find.mockRejectedValue(dbError);

      const response = await request(app).get("/api/notes/fetchallnotes");

      expect(response.status).toBe(500);
      expect(response.text).toBe("Internal Server Error");
    });

    it("should return 401 if user is not authenticated", async () => {
      fetchUser.mockImplementation((req, res, next) => {
        res.status(401).send("Unauthorized");
      });

      const response = await request(app).get("/api/notes/fetchallnotes");

      expect(response.status).toBe(401);
    });
  });

  describe("POST /addnote", () => {
    it("should create a new note for authenticated user", async () => {
      const userId = "user123";
      const noteData = {
        title: "New Note",
        description: "This is a new note",
        tag: "personal",
      };

      const savedNote = {
        _id: "newNote123",
        ...noteData,
        user: userId,
      };

      fetchUser.mockImplementation((req, res, next) => {
        req.user = { id: userId };
        next();
      });

      Note.prototype.save = jest.fn().mockResolvedValue(savedNote);

      const response = await request(app)
        .post("/api/notes/addnote")
        .send(noteData);

      expect(response.status).toBe(200);
      expect(response.body).toEqual(savedNote);
    });

    it("should add note with all required fields", async () => {
      const userId = "user456";
      const noteData = {
        title: "Complete Note",
        description: "Full description here",
        tag: "work",
      };

      fetchUser.mockImplementation((req, res, next) => {
        req.user = { id: userId };
        next();
      });

      const savedNote = {
        _id: "note456",
        ...noteData,
        user: userId,
      };

      Note.prototype.save = jest.fn().mockResolvedValue(savedNote);

      const response = await request(app)
        .post("/api/notes/addnote")
        .send(noteData);

      expect(response.status).toBe(200);
      expect(response.body.user).toBe(userId);
      expect(response.body.title).toBe(noteData.title);
      expect(response.body.description).toBe(noteData.description);
      expect(response.body.tag).toBe(noteData.tag);
    });

    it("should return 500 error when save fails", async () => {
      const userId = "user123";
      const noteData = {
        title: "Test",
        description: "Test",
        tag: "test",
      };

      fetchUser.mockImplementation((req, res, next) => {
        req.user = { id: userId };
        next();
      });

      const dbError = new Error("Save operation failed");
      Note.prototype.save = jest.fn().mockRejectedValue(dbError);

      const response = await request(app)
        .post("/api/notes/addnote")
        .send(noteData);

      expect(response.status).toBe(500);
      expect(response.text).toBe("Internal Server Error");
    });

    it("should handle missing title field", async () => {
      const userId = "user123";
      const noteData = {
        description: "No title provided",
        tag: "test",
      };

      fetchUser.mockImplementation((req, res, next) => {
        req.user = { id: userId };
        next();
      });

      const savedNote = {
        _id: "note789",
        title: undefined,
        description: noteData.description,
        tag: noteData.tag,
        user: userId,
      };

      Note.prototype.save = jest.fn().mockResolvedValue(savedNote);

      const response = await request(app)
        .post("/api/notes/addnote")
        .send(noteData);

      expect(response.status).toBe(200);
    });

    it("should return 401 if user not authenticated", async () => {
      const noteData = {
        title: "Unauthorized Note",
        description: "This should fail",
        tag: "test",
      };

      fetchUser.mockImplementation((req, res, next) => {
        res.status(401).send("Unauthorized");
      });

      const response = await request(app)
        .post("/api/notes/addnote")
        .send(noteData);

      expect(response.status).toBe(401);
    });

    it("should handle empty request body", async () => {
      const userId = "user123";
      fetchUser.mockImplementation((req, res, next) => {
        req.user = { id: userId };
        next();
      });

      const response = await request(app).post("/api/notes/addnote").send({});

      expect(response.status).toBe(200);
    });
  });
});

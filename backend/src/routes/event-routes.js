import { Router } from "express";
import { auth } from "../middleware/auth.js";
import {
  getEvents, getEventById, createEvent, getUpcomingEvents, updateEvent, deleteEvent,
} from "../controllers/event-controller.js";

const router = Router();

router.get("/", getEvents);
router.get("/upcoming", getUpcomingEvents);
router.get("/:id", getEventById);
router.post("/", auth, createEvent);
router.patch("/:id", auth, updateEvent);
router.delete("/:id", auth, deleteEvent);

export default router;

import { Router } from "express";
import type { ConsumeOptions } from "../services/queueService";
import {
  acknowledgeMessage,
  consumeMessages,
  publishMessages,
  serializeMessage
} from "../services/queueService";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

router.post("/messages", async (req, res, next) => {
  try {
    const { message, messages } = req.body ?? {};

    const payload: string[] = Array.isArray(messages)
      ? messages
      : typeof message === "string"
        ? [message]
        : [];

    if (payload.length === 0 || payload.some((item) => typeof item !== "string")) {
      res.status(400).json({
        error: "Provide 'message' as string or 'messages' as array of strings."
      });
      return;
    }

    const result = await publishMessages(payload);

    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

router.get("/messages", async (req, res, next) => {
  try {
    const limit = req.query.limit ? Number(req.query.limit) : undefined;
    const timeoutInSeconds = req.query.timeout ? Number(req.query.timeout) : undefined;
    const visibilityInSeconds = req.query.visibility ? Number(req.query.visibility) : undefined;

    if ([limit, timeoutInSeconds, visibilityInSeconds].some((value) => value !== undefined && Number.isNaN(value))) {
      res.status(400).json({
        error: "Query parameters 'limit', 'timeout', and 'visibility' must be numbers"
      });
      return;
    }

    const consumeOptions: ConsumeOptions = {};

    if (limit !== undefined) {
      consumeOptions.limit = limit;
    }
    if (timeoutInSeconds !== undefined) {
      consumeOptions.timeoutInSeconds = timeoutInSeconds;
    }
    if (visibilityInSeconds !== undefined) {
      consumeOptions.visibilityInSeconds = visibilityInSeconds;
    }

    const result = await consumeMessages(consumeOptions);

    res.json({
      requestId: result.requestId,
      messages: result.messages.map(serializeMessage)
    });
  } catch (error) {
    next(error);
  }
});

router.post("/messages/acknowledge", async (req, res, next) => {
  try {
    const { receipt } = req.body ?? {};

    if (typeof receipt !== "string" || receipt.length === 0) {
      res.status(400).json({ error: "Body must include a non-empty 'receipt' string" });
      return;
    }

    const requestId = await acknowledgeMessage(receipt);
    res.json({ requestId });
  } catch (error) {
    next(error);
  }
});

export default router;

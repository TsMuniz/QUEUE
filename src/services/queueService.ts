import type { models, requests } from "oci-queue";
import { queueClient, queueConfig } from "../oci/queueClient";

export interface PublishResult {
  requestId: string;
  messages: Array<{
    id: number;
    expireAfter?: string;
  }>;
}

export interface ConsumeOptions {
  visibilityInSeconds?: number;
  timeoutInSeconds?: number;
  limit?: number;
}

export interface ConsumeResult {
  requestId: string;
  messages: Array<models.GetMessage>;
}

export async function publishMessages(contents: string[]): Promise<PublishResult> {
  if (contents.length === 0) {
    throw new Error("At least one message is required");
  }

  const response = await queueClient.putMessages({
    queueId: queueConfig.queueId,
    putMessagesDetails: {
      messages: contents.map((content) => ({
        content
      }))
    }
  });

  return {
    requestId: response.opcRequestId,
    messages: (response.putMessages?.messages ?? []).map((message) => {
      const payload: { id: number; expireAfter?: string } = {
        id: message.id
      };

      if (message.expireAfter) {
        payload.expireAfter = message.expireAfter instanceof Date 
          ? message.expireAfter.toISOString() 
          : String(message.expireAfter);
      }

      return payload;
    })
  };
}

export async function consumeMessages(
  options: ConsumeOptions
): Promise<ConsumeResult> {
  const request: requests.GetMessagesRequest = {
    queueId: queueConfig.queueId
  };

  const visibility =
    options.visibilityInSeconds ?? queueConfig.defaultVisibilityInSeconds;
  if (visibility !== undefined) {
    request.visibilityInSeconds = visibility;
  }

  const timeout =
    options.timeoutInSeconds ?? queueConfig.defaultTimeoutInSeconds;
  if (timeout !== undefined) {
    request.timeoutInSeconds = timeout;
  }

  if (options.limit !== undefined) {
    request.limit = options.limit;
  }

  if (queueConfig.channelFilter) {
    request.channelFilter = queueConfig.channelFilter;
  }

  const response = await queueClient.getMessages(request);

  const rawMessages = response.getMessages?.messages ?? [];

  return {
    requestId: response.opcRequestId,
    messages: rawMessages
  };
}

export async function acknowledgeMessage(receipt: string): Promise<string> {
  const response = await queueClient.deleteMessage({
    queueId: queueConfig.queueId,
    messageReceipt: receipt
  });

  return response.opcRequestId;
}

export function serializeMessage(message: models.GetMessage) {
  const serialized: {
    id: number;
    content: string;
    receipt: string;
    deliveryCount: number;
    visibleAfter?: string;
    expireAfter?: string;
    createdAt?: string;
    metadata?: models.MessageMetadata;
  } = {
    id: message.id,
    content: message.content,
    receipt: message.receipt,
    deliveryCount: message.deliveryCount
  };

  if (message.visibleAfter) {
    serialized.visibleAfter = message.visibleAfter instanceof Date
      ? message.visibleAfter.toISOString()
      : String(message.visibleAfter);
  }
  if (message.expireAfter) {
    serialized.expireAfter = message.expireAfter instanceof Date
      ? message.expireAfter.toISOString()
      : String(message.expireAfter);
  }
  if (message.createdAt) {
    serialized.createdAt = message.createdAt instanceof Date
      ? message.createdAt.toISOString()
      : String(message.createdAt);
  }
  if (message.metadata) {
    serialized.metadata = message.metadata;
  }

  return serialized;
}

/**
 * BullMQ Job Queue Setup
 * Handles background job processing for agent executions
 */

import { Queue, QueueOptions } from "bullmq";
import Redis from "ioredis";

let redisClient: Redis | null = null;
let agentExecutionQueue: Queue | null = null;

/**
 * Get or create Redis connection
 */
export function getRedisClient(): Redis {
  if (!redisClient) {
    const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
    redisClient = new Redis(redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    });
  }
  return redisClient;
}

/**
 * Get or create agent execution queue
 */
export function getAgentExecutionQueue(): Queue {
  if (!agentExecutionQueue) {
    const connection = getRedisClient();
    
    const queueOptions: QueueOptions = {
      connection: {
        host: connection.options.host || "localhost",
        port: connection.options.port || 6379,
        password: connection.options.password,
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
        removeOnComplete: {
          age: 24 * 3600, // Keep completed jobs for 24 hours
          count: 1000, // Keep max 1000 completed jobs
        },
        removeOnFail: {
          age: 7 * 24 * 3600, // Keep failed jobs for 7 days
        },
      },
    };

    agentExecutionQueue = new Queue("agent-execution", queueOptions);
  }
  return agentExecutionQueue;
}

/**
 * Job types
 */
export enum JobType {
  AGENT_EXECUTION = "agent_execution",
  WORKFLOW_EXECUTION = "workflow",
  DOCUMENT_INGESTION = "document_ingestion",
}

/**
 * Job data interfaces
 */
export interface AgentExecutionJobData {
  agentId: string;
  userId: string;
  input: string;
  sessionId?: string;
  config?: {
    maxIterations?: number;
    enableStreaming?: boolean;
  };
}

export interface WorkflowExecutionJobData {
  workflowId: string;
  userId: string;
  input: Record<string, unknown>;
}

export interface DocumentIngestionJobData {
  documentId: string;
  agentId: string;
  userId: string;
}

/**
 * Add agent execution job to queue
 */
export async function addAgentExecutionJob(
  data: AgentExecutionJobData,
  options?: {
    priority?: number;
    delay?: number;
  }
) {
  const queue = getAgentExecutionQueue();
  return queue.add(
    JobType.AGENT_EXECUTION,
    data,
    {
      priority: options?.priority || 0,
      delay: options?.delay,
      jobId: `agent-${data.agentId}-${Date.now()}`,
    }
  );
}

/**
 * Get job status
 */
export async function getJobStatus(jobId: string) {
  const queue = getAgentExecutionQueue();
  const job = await queue.getJob(jobId);
  
  if (!job) {
    return null;
  }

  const state = await job.getState();
  const progress = job.progress;
  const result = job.returnvalue;
  const failedReason = job.failedReason;

  return {
    id: job.id,
    name: job.name,
    data: job.data,
    state,
    progress,
    result,
    failedReason,
    timestamp: job.timestamp,
    processedOn: job.processedOn,
    finishedOn: job.finishedOn,
  };
}

/**
 * Cleanup function
 */
export async function closeQueues() {
  if (agentExecutionQueue) {
    await agentExecutionQueue.close();
    agentExecutionQueue = null;
  }
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
}


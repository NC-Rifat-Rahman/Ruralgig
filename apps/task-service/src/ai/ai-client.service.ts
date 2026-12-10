import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  HttpClient,
  HttpNetworkError,
  HttpResponseError,
  HttpTimeoutError,
  InjectHttpClient,
} from '@nestjs/http-client';
import { AppConfig } from 'src/config/configuration';

export interface EnhancedTaskFields {
  title?: string;
  description?: string;
  requiredSkills?: string[];
  deliverables?: string[];
  estimatedHours?: number;
}

export interface TaskQualityScore {
  clarity: number;
  fairness: number;
  scamRisk: number;
  overall: number;
  flags: string[];
}

export interface QualityGateResult {
  passed: boolean;
  score: TaskQualityScore | null;
}

@Injectable()
export class AiClientService {
  private readonly logger = new Logger(AiClientService.name);
  private readonly aiConfig: AppConfig['ai'];

  constructor(
    @InjectHttpClient('ai') private readonly http: HttpClient,
    private readonly configService: ConfigService<AppConfig, true>,
  ) {
    this.aiConfig = this.configService.get('ai', { infer: true });
  }

  async enhanceTaskDescription(roughInput: string): Promise<EnhancedTaskFields | null> {
    if (!this.aiConfig.enabled) return null;
    try {
      const { data } = await this.http.post<EnhancedTaskFields>('/enhance-task', {
        json: { roughInput },
      });
      return data;
    } catch (err) {
      this.logger.warn(`ai-service enhance-task call failed, using original input: ${this.describeError(err)}`);
      return null;
    }
  }

  /**
   * Run at publish time (DRAFT -> OPEN attempt).
   * Returns `passed: true` (proceed to OPEN) unless ai-service
   * returned a verdict AND that verdict is below threshold — an
   * unreachable/erroring ai-service does not block publishing
   * AI failure shall never cause a user-facing error on core
   * operations, it just means the task publishes without a quality
   * score on record.
   */
  async runQualityGate(task: Record<string, unknown>): Promise<QualityGateResult> {
    if (!this.aiConfig.enabled) {
      return { passed: true, score: null };
    }
    try {
      const { data: score } = await this.http.post<TaskQualityScore>('/score-task', {
        json: { task },
      });
      const passed =
        score.overall >= this.aiConfig.minOverallScore &&
        score.scamRisk <= this.aiConfig.maxScamRiskScore;
      return { passed, score };
    } catch (err) {
      this.logger.warn(`ai-service score-task call failed, publishing without a quality gate: ${this.describeError(err)}`);
      return { passed: true, score: null };
    }
  }

  private describeError(err: unknown): string {
    if (err instanceof HttpResponseError) return `HTTP ${err.status} ${err.statusText}`;
    if (err instanceof HttpTimeoutError) return `timeout after ${err.timeoutMs}ms`;
    if (err instanceof HttpNetworkError) {
      return `network error (${(err.cause as NodeJS.ErrnoException | undefined)?.code ?? 'unknown'})`;
    }
    return (err as Error).message;
  }
}
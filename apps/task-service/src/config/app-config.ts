import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Env } from './env';

@Injectable()
export class AppConfig {
    constructor(
        @Inject(ConfigService) private readonly cfg: ConfigService<Env, true>
    ) { }
    get<K extends keyof Env>(key: K): Env[K] {
        return this.cfg.get(key, { infer: true }) as Env[K];
    }
}
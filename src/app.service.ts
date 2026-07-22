import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHealth() {
    return {
      status: 'ok',
      service: 'backend-biblioteca-ep',
      timestamp: new Date().toISOString(),
    };
  }
}

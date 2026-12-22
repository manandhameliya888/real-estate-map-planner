import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getInfo() {
    return {
      name: 'PlotPlanner API',
      version: '0.2.0',
      endpoints: [
        'GET /health',
        'POST /auth/signup',
        'POST /auth/login',
        'GET /auth/me                (auth)',
        'GET|POST /projects          (auth)',
        'GET|PATCH|DELETE /projects/:id (auth)',
        'POST /layout/generate       (auth)',
        'POST /layout/pack           (auth)',
        'GET /export/:projectId/pdf  (auth)',
        'GET /zoning/presets',
        'GET /gis/parcel',
      ],
    };
  }
}

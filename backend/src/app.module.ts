import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { ProjectsModule } from './projects/projects.module';
import { LayoutModule } from './layout/layout.module';
import { ExportModule } from './export/export.module';
import { ZoningModule } from './zoning/zoning.module';
import { GisModule } from './gis/gis.module';
import { CollabModule } from './collab/collab.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        // 127.0.0.1 rather than localhost: Node may resolve localhost to IPv6 (::1),
        // which a default Windows MongoDB install does not listen on.
        uri: config.get<string>('MONGODB_URI') || 'mongodb://127.0.0.1:27017/plotplanner',
        serverSelectionTimeoutMS: 5000,
      }),
    }),
    AuthModule,
    ProjectsModule,
    LayoutModule,
    ExportModule,
    ZoningModule,
    GisModule,
    CollabModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}

import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DocumentsModule } from './documents/documents.module';
import { MulterModule } from '@nestjs/platform-express';
import { CategoriesModule } from './categories/categories.module';
import { QuizzesModule } from './quizzes/quizzes.module';
import { FilesModule } from './files/files.module';
import { TextModule } from './text/text.module';
import { HealthModule } from './health/health.module';
import * as multer from 'multer';

// Kontrolery i serwisy są rejestrowane tylko w swoich modułach domenowych
// (wcześniej też tutaj, przez co każda trasa była zmapowana dwa razy, a CategoriesService miał dwie instancje).
@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: '.env',
      isGlobal: true,
    }),
    DocumentsModule,
    MulterModule.register({
      storage: multer.memoryStorage(),
    }),
    CategoriesModule,
    QuizzesModule,
    FilesModule,
    TextModule,
    HealthModule,
  ],
})
export class AppModule {}

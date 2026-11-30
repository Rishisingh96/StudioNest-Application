import { User as PrismaUser, Role } from '@prisma/client';

export type SafeUser = Omit<PrismaUser, 'password'> & {
  _id: string; // Backward compatibility with legacy code accessing req.user._id
};

declare global {
  namespace Express {
    namespace Multer {
      interface File {
        fieldname: string;
        originalname: string;
        encoding: string;
        mimetype: string;
        size: number;
        destination: string;
        filename: string;
        path: string;
        buffer: Buffer;
      }
    }

    interface Request {
      user?: SafeUser;
      file?: Express.Multer.File;
      files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] };
    }
  }
}

export {};

import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { RegisterDTO, LoginDTO } from './auth.dto';

export class AuthController {
  static async registerUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: RegisterDTO = req.body;
      const result = await AuthService.register(dto);
      res.status(201).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async loginUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto: LoginDTO = req.body;
      const result = await AuthService.login(dto);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  static async getUsers(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await AuthService.getUsers();
      res.status(200).json(users);
    } catch (error) {
      next(error);
    }
  }
}

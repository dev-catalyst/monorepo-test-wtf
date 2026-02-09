import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly _configService: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-admin-api-key'];

    const adminApiKey = this._configService.get<string>('ADMIN_API_KEY');

    if (!apiKey || !adminApiKey || apiKey !== adminApiKey) {
      throw new UnauthorizedException('Invalid admin credentials');
    }

    // Set admin context
    request.adminUser = {
      userId: 'admin',
      apiKey: apiKey,
    };

    return true;
  }
}

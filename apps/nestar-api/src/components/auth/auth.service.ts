import { Injectable } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { JwtService } from '@nestjs/jwt';
import { Member } from '../../libs/dto/member/member.js';
import { T } from '../../libs/types/common.js';
import { shapeIntoMongoObjectId } from '../../libs/config.js';

@Injectable()
export class AuthService {
    constructor(private jwtService: JwtService) { }
    public async hashPassword(memberPassword: string): Promise<string> {
        const salt = await bcrypt.genSalt();
        return await bcrypt.hash(memberPassword, salt);
    }

    public async comparePasswords(password: string, hashedPassword: string): Promise<boolean> {
        return await bcrypt.compare(password, hashedPassword);
    }
    public async createToken(member: Member): Promise<string> {
        const payload: T = {};
        const tokenFields = ['_id', 'memberNick', 'memberType'] as const satisfies readonly (keyof Member)[];

        for (const field of tokenFields) {
            payload[field] = member[field];
        }
        delete payload.memberPassword;
        return await this.jwtService.signAsync(payload);
    }

    public async verifyToken(token: string): Promise<Member> {
        const member = await this.jwtService.verifyAsync(token);
        member._id = shapeIntoMongoObjectId(member._id);
        return member;
    }
}

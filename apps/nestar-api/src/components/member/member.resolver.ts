import { Args, Mutation, Query, Resolver } from '@nestjs/graphql';
import { MemberService } from './member.service.js';
import { AgentsInquiry, LoginInput, MemberInput, MembersInquiry } from '../../libs/dto/member/member.input.js';
import { Member, Members } from '../../libs/dto/member/member.js';
import { AuthGuard } from '../auth/guards/auth.guard.js';
import { UseGuards } from '@nestjs/common';
import { AuthMember } from '../auth/decorators/authMember.decorator.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { MemberType } from '../../libs/enums/member.enum.js';
import type { ObjectId } from 'mongoose';
import { MemberUpdate } from '../../libs/dto/member/member.update.js';
import { getSerialForImage, shapeIntoMongoObjectId, validMimeTypes } from '../../libs/config.js';
import { WithoutGuard } from '../auth/guards/without.guard.js';
import { GraphQLUpload, type FileUpload } from 'graphql-upload';
import { createWriteStream } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';
import { Message } from '../../libs/enums/common.enum.js';

@Resolver()
export class MemberResolver {
    constructor(private readonly memberService: MemberService) { }

    @Mutation(() => Member)
    public async signup(@Args('input') input: MemberInput): Promise<Member> {
        console.log('Mutation: signup');
        return this.memberService.signup(input);
    }

    @Mutation(() => Member)
    public async login(@Args('input') input: LoginInput): Promise<Member> {
        console.log('Mutation: login');
        return await this.memberService.login(input);
    }

    @UseGuards(AuthGuard)
    @Mutation(() => String)
    public async updateMember(
        @Args('input') input: MemberUpdate,
        @AuthMember('_id') memberId: ObjectId
    ): Promise<Member> {
        console.log('Mutation: updateMember');
        return await this.memberService.updateMember(memberId, input);
    }

    @UseGuards(AuthGuard)
    @Query(() => String)
    public async checkAuth(@AuthMember('memberNick') memberNick: string): Promise<string> {
        console.log('Query: checkAuth');
        console.log('memberNick:', memberNick);
        return `Hi ${memberNick}`;
    }

    @Roles(MemberType.USER, MemberType.AGENT)
    @UseGuards(RolesGuard)
    @Query(() => String)
    public async checkAuthRoles(@AuthMember() authMember: Member): Promise<string> {
        console.log('Query: checkAuthRoles');
        return `Hi ${authMember.memberNick}, you are ${authMember.memberType} (memberId: ${authMember._id})`;
    }

    @UseGuards(WithoutGuard)
    @Query(() => Member)
    public async getMember(@Args('memberId') input: string, @AuthMember('_id') memberId: ObjectId): Promise<Member> {
        console.log('Query: getMember');
        const targetId = shapeIntoMongoObjectId(input);
        return await this.memberService.getMember(memberId, targetId);
    }

    @UseGuards(WithoutGuard)
    @Query(() => Members)
    public async getAgents(@Args('input') input: AgentsInquiry, @AuthMember('_id') memberId: ObjectId): Promise<Members> {
        console.log('Query: getAgents');
        return await this.memberService.getAgents(memberId, input);
    }

    //** ADMIN */

    @Roles(MemberType.ADMIN)
    @UseGuards(RolesGuard)
    @Query(() => Members)
    public async getAllMembersByAdmin(@Args('input') input: MembersInquiry): Promise<Members> {
        console.log('Query: getAllMembersByAdmin')
        return await this.memberService.getAllMembersByAdmin(input);
    }

    // Authorization: ADMIN
    @Mutation(() => Member)
    public async updateMemberByAdmin(@Args('input') input: MemberUpdate): Promise<Member> {
        console.log('Mutation: updateMemberByAdmin');
        return await this.memberService.updateMemberByAdmin(input);
    }

    //** Uploader */

    @UseGuards(AuthGuard)
    @Mutation(() => String)
    public async imageUploader(
        @Args({ name: 'file', type: () => GraphQLUpload }) file: Promise<FileUpload>,
        @Args('target', { type: () => String }) target: string,
        @AuthMember('_id') memberId: ObjectId,
    ): Promise<string> {
        const folder = target === 'member' ? 'members' : target;
        if (!['members', 'article', 'property'].includes(folder)) throw new Error(Message.UPLOAD_FAILED);
        const { createReadStream, filename, mimetype } = await file;
        if (!filename) throw new Error(Message.UPLOAD_FAILED);
        if (!validMimeTypes.includes(mimetype)) throw new Error(Message.PROVIDE_ALLOWED_FORMAT);

        const directory = `uploads/${folder}`;
        await mkdir(directory, { recursive: true });
        const url = `${directory}/${getSerialForImage(mimetype === 'image/png' ? 'image.png' : 'image.jpg')}`;
        try {
            await pipeline(createReadStream(), createWriteStream(url));
            if (folder === 'members') await this.memberService.saveMemberImage(memberId, url);
            return url;
        } catch (error) {
            await rm(url, { force: true });
            throw error;
        }
    }

@UseGuards(AuthGuard)
@Mutation((returns) => [String])
public async imagesUploader(
    @Args('files', { type: () => [GraphQLUpload] })
files: Promise < FileUpload > [],
    @Args('target') target: String,
): Promise < string[] > {
    console.log('Mutation: imagesUploader');

    const uploadedImages: string[] = [];
    const promisedList = files.map(async (img: Promise<FileUpload>, index: number): Promise<Promise<void>> => {
        try {
            const { filename, mimetype, createReadStream } = await img;

            const validMime = validMimeTypes.includes(mimetype);
            if (!validMime) throw new Error(Message.PROVIDE_ALLOWED_FORMAT);

            const imageName = getSerialForImage(filename);
            const url = `uploads/${target}/${imageName}`;
            const stream = createReadStream();

            const result = await new Promise((resolve, reject) => {
                stream
                    .pipe(createWriteStream(url))
                    .on('finish', () => resolve(true))
                    .on('error', () => reject(false));
            });
            if (!result) throw new Error(Message.UPLOAD_FAILED);

            uploadedImages[index] = url;
        } catch (err) {
            console.log('Error, file missing!');
        }
    });

    await Promise.all(promisedList);
    return uploadedImages;
}

}

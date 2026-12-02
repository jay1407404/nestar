import { Module } from '@nestjs/common';
import { MemberModule } from './member/member.module.js';
import { PropertyModule } from './property/property.module.js';

@Module({
  imports: [MemberModule, PropertyModule]
})
export class ComponentsModule {}

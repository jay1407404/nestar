import { Resolver } from '@nestjs/graphql';
import { PropertyService } from './property.service.js';

@Resolver() 
export class PropertyResolver {

    constructor(private readonly PropertyService: PropertyService) {}

    
    
}

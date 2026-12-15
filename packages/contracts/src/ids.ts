import { v7 as uuidv7 } from 'uuid';
import { z } from 'zod';

export type Brand<T, Name extends string> = T & { readonly __brand: Name };

export type CampaignId = Brand<string, 'CampaignId'>;
export type MemberId = Brand<string, 'MemberId'>;
export type CharacterId = Brand<string, 'CharacterId'>;
export type ClockId = Brand<string, 'ClockId'>;
export type RoomId = Brand<string, 'RoomId'>;
export type FeatureId = Brand<string, 'FeatureId'>;
export type FactionId = Brand<string, 'FactionId'>;
export type RaidId = Brand<string, 'RaidId'>;
export type InvasionId = Brand<string, 'InvasionId'>;
export type EventId = Brand<string, 'EventId'>;
export type AdventurerId = Brand<string, 'AdventurerId'>;
export type DutyRequestId = Brand<string, 'DutyRequestId'>;

function brandedIdSchema<Name extends string>(name: Name) {
  return z
    .uuid(`Invalid ${name}`)
    .transform((value) => value as Brand<string, Name>);
}

export const campaignIdSchema = brandedIdSchema('CampaignId');
export const memberIdSchema = brandedIdSchema('MemberId');
export const characterIdSchema = brandedIdSchema('CharacterId');
export const clockIdSchema = brandedIdSchema('ClockId');
export const roomIdSchema = brandedIdSchema('RoomId');
export const featureIdSchema = brandedIdSchema('FeatureId');
export const factionIdSchema = brandedIdSchema('FactionId');
export const raidIdSchema = brandedIdSchema('RaidId');
export const invasionIdSchema = brandedIdSchema('InvasionId');
export const eventIdSchema = brandedIdSchema('EventId');
export const adventurerIdSchema = brandedIdSchema('AdventurerId');
export const dutyRequestIdSchema = brandedIdSchema('DutyRequestId');

/** Generate an RFC 9562 UUIDv7 identifier, typed as the requested branded ID. */
export function newId<T extends string = string>(): T {
  return uuidv7() as T;
}

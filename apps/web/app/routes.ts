import { index, layout, route, type RouteConfig } from '@react-router/dev/routes';

export default [
  index('routes/home.tsx'),
  route('about', 'routes/about.tsx'),
  route('dev/ui', 'routes/dev.ui.tsx'),
  route('campaigns', 'routes/campaigns.tsx'),
  route('join/:code', 'routes/join.tsx'),
  layout('routes/campaign.layout.tsx', [
    route('c/:campaignId/setup', 'routes/c.setup.tsx'),
    route('c/:campaignId/cycle', 'routes/c.cycle.tsx'),
    route('c/:campaignId/dungeon', 'routes/c.dungeon.tsx'),
    route('c/:campaignId/raid', 'routes/c.raid.tsx'),
    route('c/:campaignId/raid/vote', 'routes/c.raid.vote.tsx'),
    route('c/:campaignId/fallout', 'routes/c.fallout.tsx'),
    route('c/:campaignId/invasion', 'routes/c.invasion.tsx'),
    route('c/:campaignId/duty/:requestId', 'routes/c.duty.tsx'),
    route('c/:campaignId/factions', 'routes/c.factions.tsx'),
    route('c/:campaignId/gm', 'routes/c.gm.tsx'),
    route('c/:campaignId/characters/:characterId', 'routes/c.character.tsx'),
    route('c/:campaignId/build', 'routes/c.build.tsx'),
    route('c/:campaignId/me', 'routes/c.me.tsx'),
    route('c/:campaignId/downtime', 'routes/c.downtime.tsx'),
  ]),
] satisfies RouteConfig;

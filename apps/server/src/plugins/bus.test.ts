import { describe, expect, it } from 'vitest';
import { createInMemoryCampaignBus, type CampaignBusMessage } from '#plugins/bus';

describe('WO-040 campaign bus', () => {
  it('delivers published events in seq order and tracks presence accurately', () => {
    const bus = createInMemoryCampaignBus();
    const received: CampaignBusMessage[] = [];
    const unsubscribe = bus.subscribe('camp-1', (msg) => received.push(msg));

    const disconnectA = bus.connectPresence('camp-1', 'member-a');
    expect(bus.presenceSnapshot('camp-1')).toEqual({ 'member-a': true });

    bus.publish('camp-1', { seq: 1, type: 'roll.made', visibility: 'all' });
    bus.publish('camp-1', { seq: 2, type: 'clock.ticked', visibility: 'all' });
    bus.publish('camp-1', { seq: 3, type: 'gm.note_changed', visibility: 'gm' });

    disconnectA();
    expect(bus.presenceSnapshot('camp-1', ['member-a'])).toEqual({ 'member-a': false });

    unsubscribe();
    bus.publish('camp-1', { seq: 4, type: 'clock.cleared', visibility: 'all' });

    const eventSeqs = received
      .filter((m) => m.kind === 'event')
      .map((m) => m.event.seq);
    expect(eventSeqs).toEqual([1, 2, 3]);
  });
});

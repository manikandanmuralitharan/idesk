import { canTransitionStatus, RequestStatus } from '@idesk/shared';

describe('Service Request Lifecycle Transitions', () => {
  it('allows OPEN -> IN_PROGRESS and IN_PROGRESS -> RESOLVED', () => {
    expect(
      canTransitionStatus(RequestStatus.OPEN, RequestStatus.IN_PROGRESS),
    ).toBe(true);
    expect(
      canTransitionStatus(RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED),
    ).toBe(true);
  });

  it('rejects skipping OPEN -> RESOLVED or backward transitions', () => {
    expect(
      canTransitionStatus(RequestStatus.OPEN, RequestStatus.RESOLVED),
    ).toBe(false);
    expect(
      canTransitionStatus(RequestStatus.IN_PROGRESS, RequestStatus.OPEN),
    ).toBe(false);
    expect(
      canTransitionStatus(RequestStatus.RESOLVED, RequestStatus.IN_PROGRESS),
    ).toBe(false);
    expect(
      canTransitionStatus(RequestStatus.RESOLVED, RequestStatus.OPEN),
    ).toBe(false);
  });
});

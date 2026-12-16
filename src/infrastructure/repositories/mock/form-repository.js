/** Demonstration boundary: no network request and no storage of entered data. */
export class MockFormRepository {
  async submit() { return { status: 'unavailable' }; }
}

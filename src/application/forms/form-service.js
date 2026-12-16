export function createFormService(repository) {
  return Object.freeze({ submit: submission => repository.submit(submission) });
}

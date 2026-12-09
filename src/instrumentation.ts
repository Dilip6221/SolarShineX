export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startGoogleReviewCronScheduler } = await import(
      "./lib/googleReviewCron"
    );
    startGoogleReviewCronScheduler();
  }
}

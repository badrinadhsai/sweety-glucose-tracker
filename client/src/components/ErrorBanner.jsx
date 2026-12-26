/** One place to show an error message coming from the API or the form. */
export default function ErrorBanner({ message }) {
  if (!message) return null;
  return (
    <p className="error-banner" role="alert">
      {message}
    </p>
  );
}

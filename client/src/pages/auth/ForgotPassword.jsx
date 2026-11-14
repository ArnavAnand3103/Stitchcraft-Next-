import { useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, ArrowLeft, CheckCircle2 } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout.jsx";
import FormField from "../../components/common/FormField.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import { authService } from "../../services/authService.js";
import { getErrorMessage } from "../../services/api.js";
import { isEmail } from "../../utils/validators.js";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return setError("Email address is required");
    if (!isEmail(email.trim())) return setError("Enter a valid email address");

    setError("");
    setServerError("");
    setSubmitting(true);
    try {
      await authService.forgotPassword(email.trim().toLowerCase());
      setSent(true);
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Account Security"
      headline={
        <>
          Every Great Fit
          <br />
          <span className="italic text-champagne">Begins With Trust.</span>
        </>
      }
      description="We take your privacy seriously. Reset links are time-limited and can be used only once."
      title="Reset Password"
      subtitle="Enter the email linked to your account and we will send you a secure reset link."
    >
      <AnimatePresence mode="wait">
        {sent ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6 text-center"
          >
            <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-champagne/15">
              <CheckCircle2 className="text-champagne" size={28} />
            </div>
            <div className="space-y-2">
              <h3 className="font-serif text-xl text-espresso">Check your inbox</h3>
              <p className="text-sm leading-relaxed text-muted">
                If an account exists for <span className="font-medium text-espresso">{email}</span>, a password reset link is on its way. The link expires shortly.
              </p>
            </div>
            <Link to="/login" className="inline-flex items-center gap-2 text-sm font-medium text-espresso transition-colors hover:text-champagne">
              <ArrowLeft size={16} /> Back to login
            </Link>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={handleSubmit} noValidate className="space-y-6" exit={{ opacity: 0 }}>
            {serverError && (
              <div role="alert" className="flex items-start gap-2.5 rounded-luxe border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                {serverError}
              </div>
            )}
            <FormField label="Email Address" htmlFor="email" error={error}>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                error={error}
              />
            </FormField>
            <Button type="submit" fullWidth loading={submitting}>
              {submitting ? "Sending link" : "Send Reset Link"}
            </Button>
            <div className="text-center">
              <Link to="/login" className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-espresso">
                <ArrowLeft size={16} /> Back to login
              </Link>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </AuthLayout>
  );
}

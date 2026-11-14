import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { ArrowLeft } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout.jsx";
import PasswordStrength from "../../components/auth/PasswordStrength.jsx";
import FormField from "../../components/common/FormField.jsx";
import PasswordInput from "../../components/common/PasswordInput.jsx";
import Button from "../../components/common/Button.jsx";
import { authService } from "../../services/authService.js";
import { getErrorMessage } from "../../services/api.js";
import { isStrongPassword } from "../../utils/validators.js";

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [values, setValues] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!values.password) errs.password = "Password is required";
    else if (!isStrongPassword(values.password)) errs.password = "Use 8+ characters with a letter and a number";
    if (!values.confirmPassword) errs.confirmPassword = "Please confirm your password";
    else if (values.confirmPassword !== values.password) errs.confirmPassword = "Passwords do not match";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      const res = await authService.resetPassword({ token, password: values.password });
      toast.success(res.message);
      navigate("/login", { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      eyebrow="Account Security"
      headline={
        <>
          A Fresh Start.
          <br />
          <span className="italic text-champagne">Stitched Anew.</span>
        </>
      }
      description="Choose a new password to secure your StitchCraft account."
      title="Set New Password"
      subtitle="Create a strong password you have not used before."
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <FormField label="New Password" htmlFor="password" error={errors.password}>
          <div className="space-y-3">
            <PasswordInput id="password" name="password" autoComplete="new-password" placeholder="Create a new password" value={values.password} onChange={handleChange} error={errors.password} />
            <PasswordStrength password={values.password} />
          </div>
        </FormField>

        <FormField label="Confirm Password" htmlFor="confirmPassword" error={errors.confirmPassword}>
          <PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" placeholder="Re-enter your new password" value={values.confirmPassword} onChange={handleChange} error={errors.confirmPassword} />
        </FormField>

        <Button type="submit" fullWidth loading={submitting}>
          {submitting ? "Updating password" : "Update Password"}
        </Button>
      </form>

      <div className="mt-8 text-center">
        <Link to="/login" className="inline-flex items-center gap-2 text-sm text-muted transition-colors hover:text-espresso">
          <ArrowLeft size={16} /> Back to login
        </Link>
      </div>
    </AuthLayout>
  );
}

"use client";

import { ArrowRight, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { AuthError, type Fields, type Errors } from "../lib/api";

function validate(form: HTMLFormElement, fields: Fields) {
  const errors: Errors = {};
  for (const input of form.querySelectorAll("input")) {
    const { name, value, type } = input;
    if (input.required && !(type === "password" ? value : value.trim())) {
      errors[name] = ["This field is required."];
    } else if (input.validity.typeMismatch) {
      errors[name] = ["Enter a valid email address."];
    } else if (name === "username" && /[@\s]/.test(value)) {
      errors[name] = ["Choose a username without spaces or @."];
    } else if (input.autocomplete === "new-password" && name !== "confirm_password"
      && value.length < 8) {
      errors[name] = ["Use at least 8 characters."];
    } else if (name === "confirm_password" && value !== (fields.new_password ?? fields.password)) {
      errors[name] = ["Passwords do not match."];
    }
  }
  return errors;
}

export function useAccountForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState("");

  function submit(action: (data: Fields) => Promise<string>) {
    return async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (busy) return;
      const form = event.currentTarget;
      const data = Object.fromEntries(new FormData(form)) as Fields;
      let issues = validate(form, data);
      setSuccess("");
      if (!Object.keys(issues).length) {
        setErrors({});
        setBusy(true);
        try {
          setSuccess(await action(data));
          return;
        } catch (error) {
          if (error instanceof AuthError && error.status === 401) {
            window.location.replace("/login?expired=1");
            return;
          }
          issues = error instanceof AuthError ? error.errors : {
            non_field_errors: ["Couldn’t reach GarageX. Check your connection and try again."],
          };
        } finally {
          setBusy(false);
        }
      }
      setErrors(issues);
      const first = form.elements.namedItem(Object.keys(issues)[0]);
      if (first instanceof HTMLInputElement) first.focus();
    };
  }

  function clear(event: FormEvent<HTMLFormElement>) {
    const { name } = event.target as HTMLInputElement;
    setSuccess("");
    setErrors((previous) => {
      const next = { ...previous };
      delete next[name];
      delete next.non_field_errors;
      return next;
    });
  }

  const general = errors.non_field_errors || errors.token || errors.uid;
  const feedback = (
    <>
      {general && <p role="alert" className="form-error">{general.join(" ")}</p>}
      {success && <p role="status" className="form-success">{success}</p>}
    </>
  );
  return { submit, busy, errors, success, feedback, clear };
}

type InputProps = {
  name: string;
  label: string;
  autoComplete: string;
  errors: Errors;
  initial?: string;
  strength?: boolean;
};

export function Field({ name, label, errors, autoComplete, initial, strength }: InputProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const [score, setScore] = useState(0);
  const password = name.includes("password");
  const error = errors[name]?.join(" ");

  return (
    <div className="account-field">
      <label htmlFor={id}>{label}</label>
      <div className="input-frame">
        <input
          id={id}
          name={name}
          type={password && !visible ? "password" : name === "email" ? "email" : "text"}
          autoComplete={autoComplete}
          maxLength={password ? 1024 : name === "email" || name === "identifier" ? 254 : 150}
          defaultValue={initial}
          required
          aria-invalid={!!error}
          aria-describedby={error || strength ? id + "-help" : undefined}
          onChange={strength ? (event) => {
            const value = event.target.value;
            const variety = [/[A-Z]/, /[a-z]/, /\d/, /[^\w]/].filter((r) => r.test(value)).length;
            setScore(!value ? 0 : value.length < 8 ? 1 :
              Math.min(4, 1 + Math.floor(value.length / 8) + Number(variety >= 3)));
          } : undefined}
        />
        {password && (
          <button type="button" className="eye" onClick={() => setVisible(!visible)}
            aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()} aria-controls={id}>
            {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
          </button>
        )}
      </div>
      <div id={id + "-help"}>
        {error && <p className="field-error" role="alert">{error}</p>}
        {strength && (
          <div className="strength" data-score={score} role="status">
            <span className="bars" aria-hidden>
              {[1, 2, 3, 4].map((n) => <i key={n} className={score >= n ? "filled" : ""} />)}
            </span>
            {["8+ characters", "Weak", "Fair", "Good", "Strong"][score]}
          </div>
        )}
      </div>
    </div>
  );
}

export function NameFields({ errors, user }: { errors: Errors; user?: { first_name: string; last_name: string } }) {
  return (
    <div className="name-fields">
      <Field name="first_name" label="First name" autoComplete="given-name"
        errors={errors} initial={user?.first_name} />
      <Field name="last_name" label="Last name" autoComplete="family-name"
        errors={errors} initial={user?.last_name} />
    </div>
  );
}

export function PasswordPair({ errors, register = false }: { errors: Errors; register?: boolean }) {
  return (
    <>
      <Field name={register ? "password" : "new_password"} label={register ? "Password" : "New password"}
        autoComplete="new-password" errors={errors} strength />
      <Field name="confirm_password" label="Confirm password" autoComplete="new-password" errors={errors} />
    </>
  );
}

export function Submit({ busy, label }: { busy: boolean; label: string }) {
  return (
    <button type="submit" className="account-submit" disabled={busy} aria-busy={busy}>
      {busy ? <><LoaderCircle className="motion-safe:animate-spin" size={18} aria-hidden /> Please wait…</>
        : <>{label}<ArrowRight size={18} aria-hidden /></>}
    </button>
  );
}

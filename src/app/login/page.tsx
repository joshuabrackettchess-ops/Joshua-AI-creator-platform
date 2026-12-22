import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { Field, inputClass } from "@/components/ui";
import { demoLoginAction, loginAction } from "@/lib/platform-actions";

export default function LoginPage() {
  return (
    <div className="login-screen">
      <section className="login-brand">
        <div>
          <p className="login-kicker">Business OS</p>
          <h1>Run the company from one quiet workspace.</h1>
          <p className="login-lead">
            Sales, stock, purchasing, people, and money, ready for a business that opened this morning.
          </p>
        </div>
        <dl className="login-points">
          <div>
            <dt>Showroom</dt>
            <dd>Cedar & Co. Furniture</dd>
          </div>
          <div>
            <dt>Market</dt>
            <dd>Northwind Market</dd>
          </div>
        </dl>
      </section>
      <section className="login-panel">
        <div className="login-card">
          <p className="login-kicker">Welcome back</p>
          <h2>Sign in</h2>
          <p className="login-copy">Open a sample company, or sign in to your own.</p>
          <div className="login-demos">
            <form action={demoLoginAction}>
              <input type="hidden" name="account" value="cedar" />
              <button className="demo-choice" type="submit">
                <span>Cedar & Co. Furniture</span>
                <small>Furniture showroom · Maya Chen</small>
              </button>
            </form>
            <form action={demoLoginAction}>
              <input type="hidden" name="account" value="northwind" />
              <button className="demo-choice" type="submit">
                <span>Northwind Market</span>
                <small>Neighborhood retail · Owner</small>
              </button>
            </form>
          </div>
          <div className="login-divider">or sign in with email</div>
          <ActionForm action={loginAction} submitLabel="Sign in">
            <Field label="Email">
              <input className={inputClass} name="email" type="email" required />
            </Field>
            <Field label="Password">
              <input className={inputClass} name="password" type="password" required />
            </Field>
          </ActionForm>
          <p className="login-foot">
            New business? <Link href="/setup">Start setup</Link>
          </p>
        </div>
      </section>
    </div>
  );
}

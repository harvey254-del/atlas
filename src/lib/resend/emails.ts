import { Resend } from 'resend'

const resend = new Resend(process.env.RESEND_API_KEY!)
const FROM = process.env.RESEND_FROM_EMAIL || 'matches@atlas.earth'
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://atlas.earth'

// ─── Match Invitation ─────────────────────────────────────────────────────────

export async function sendMatchInvitation(params: {
  to: string
  userName: string
  problemTitle: string
  subProblemTitle: string
  explanation: string
  matchScore: number
  acceptUrl: string
}) {
  const scorePercent = Math.round(params.matchScore * 100)

  await resend.emails.send({
    from: `Atlas <${FROM}>`,
    to: params.to,
    subject: `You've been matched — ${params.subProblemTitle}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
           background: #f4f4f0; margin: 0; padding: 40px 20px; color: #1a1a18; }
    .card { background: #fff; border-radius: 12px; max-width: 560px; margin: 0 auto;
            padding: 40px; border: 1px solid #e8e8e0; }
    .logo { font-size: 13px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase;
            color: #888; margin-bottom: 32px; }
    h1 { font-size: 22px; font-weight: 500; margin: 0 0 8px; line-height: 1.3; }
    .problem-label { font-size: 12px; color: #888; text-transform: uppercase;
                     letter-spacing: .08em; margin-bottom: 24px; }
    .explanation { background: #f8f8f4; border-radius: 8px; padding: 16px 20px;
                   font-size: 14px; line-height: 1.6; color: #444; margin: 24px 0; }
    .score { display: inline-block; background: #eef5e8; color: #2d6a1f;
             padding: 4px 12px; border-radius: 20px; font-size: 13px; font-weight: 500;
             margin-bottom: 24px; }
    .cta { display: block; background: #1a1a18; color: #fff; text-decoration: none;
           border-radius: 8px; padding: 14px 24px; font-size: 14px; font-weight: 500;
           text-align: center; margin: 24px 0; }
    .footer { font-size: 12px; color: #aaa; margin-top: 32px; text-align: center; }
    .divider { border: none; border-top: 1px solid #f0f0e8; margin: 24px 0; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">Atlas</div>
    <h1>${params.subProblemTitle}</h1>
    <div class="problem-label">Part of: ${params.problemTitle}</div>
    <span class="score">${scorePercent}% skill match</span>
    <div class="explanation">
      <strong>Why you were matched:</strong><br><br>
      ${params.explanation}
    </div>
    <hr class="divider">
    <p style="font-size:14px;color:#444;margin:0 0 16px;">
      This is a specific sub-problem that needs your exact expertise.
      The match was made by our AI after analyzing your skills against
      what this problem requires — not a generic invitation.
    </p>
    <a href="${params.acceptUrl}" class="cta">View this match →</a>
    <div class="footer">
      Atlas — matching human expertise to the world's most important problems.<br>
      <a href="${APP_URL}/unsubscribe" style="color:#aaa;">Unsubscribe</a>
    </div>
  </div>
</body>
</html>
    `.trim(),
  })
}

// ─── Team Formed ──────────────────────────────────────────────────────────────

export async function sendTeamFormedEmail(params: {
  to: string
  userName: string
  problemTitle: string
  teamMembers: Array<{ name: string; role: string }>
  slackChannelUrl?: string
  dashboardUrl: string
}) {
  const membersHtml = params.teamMembers
    .map(m => `<li style="margin:4px 0;"><strong>${m.name}</strong> — ${m.role}</li>`)
    .join('')

  await resend.emails.send({
    from: `Atlas <${FROM}>`,
    to: params.to,
    subject: `Your team is ready — ${params.problemTitle}`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
           background: #f4f4f0; margin: 0; padding: 40px 20px; color: #1a1a18; }
    .card { background: #fff; border-radius: 12px; max-width: 560px; margin: 0 auto;
            padding: 40px; border: 1px solid #e8e8e0; }
    .logo { font-size: 13px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase;
            color: #888; margin-bottom: 32px; }
    h1 { font-size: 22px; font-weight: 500; margin: 0 0 24px; }
    .team-box { background: #f8f8f4; border-radius: 8px; padding: 16px 20px; margin: 20px 0; }
    .team-box ul { margin: 8px 0; padding-left: 20px; font-size: 14px; color: #444; }
    .cta { display: block; background: #1a1a18; color: #fff; text-decoration: none;
           border-radius: 8px; padding: 14px 24px; font-size: 14px; font-weight: 500;
           text-align: center; margin: 24px 0; }
    .footer { font-size: 12px; color: #aaa; margin-top: 32px; text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <div class="logo">Atlas</div>
    <h1>Your team is assembled.</h1>
    <p style="font-size:14px;color:#444;margin:0 0 16px;">
      All members have accepted their match for <strong>${params.problemTitle}</strong>.
      Here's who you'll be working with:
    </p>
    <div class="team-box">
      <strong style="font-size:13px;text-transform:uppercase;letter-spacing:.06em;color:#888;">Your team</strong>
      <ul>${membersHtml}</ul>
    </div>
    ${params.slackChannelUrl ? `
    <p style="font-size:14px;color:#444;">
      A Slack channel has been created for your team.
      <a href="${params.slackChannelUrl}" style="color:#1a1a18;">Join it here →</a>
    </p>
    ` : ''}
    <a href="${params.dashboardUrl}" class="cta">Go to your workspace →</a>
    <div class="footer">
      Atlas — matching human expertise to the world's most important problems.
    </div>
  </div>
</body>
</html>
    `.trim(),
  })
}

// ─── Sprint ending reminder ───────────────────────────────────────────────────

export async function sendSprintEndingEmail(params: {
  to: string
  userName: string
  problemTitle: string
  daysRemaining: number
  ratingUrl: string
}) {
  await resend.emails.send({
    from: `Atlas <${FROM}>`,
    to: params.to,
    subject: `${params.daysRemaining} days left — rate your team`,
    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
           background: #f4f4f0; margin: 0; padding: 40px 20px; }
    .card { background: #fff; border-radius: 12px; max-width: 560px; margin: 0 auto;
            padding: 40px; border: 1px solid #e8e8e0; }
    .cta { display: block; background: #1a1a18; color: #fff; text-decoration: none;
           border-radius: 8px; padding: 14px 24px; font-size: 14px; font-weight: 500;
           text-align: center; margin: 24px 0; }
  </style>
</head>
<body>
  <div class="card">
    <p style="font-size:13px;color:#888;text-transform:uppercase;letter-spacing:.08em;margin:0 0 24px;">Atlas</p>
    <h1 style="font-size:22px;font-weight:500;margin:0 0 16px;">
      ${params.daysRemaining} days left on your sprint
    </h1>
    <p style="font-size:14px;color:#444;line-height:1.6;margin:0 0 24px;">
      Your sprint for <strong>${params.problemTitle}</strong> is ending soon.
      Please rate your teammates — this is what keeps the matching system accurate
      for everyone, and what builds your reputation on Atlas.
    </p>
    <a href="${params.ratingUrl}" class="cta">Rate your team →</a>
  </div>
</body>
</html>
    `.trim(),
  })
}

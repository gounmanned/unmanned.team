# Unmanned incident response plan

Unmanned is a product and a service. The product watches over your business. This plan is our promise for how we look after you. Each heading ends with its address on the page, for example #plan-severity. In the CMMC list, “the organization” means the customer. “Unmanned” means the company, its security platform and the people who run it. This is Unmanned’s own plan. It supports a customer’s CMMC work but doesn’t replace the customer’s own plan or policies.

## Our commitments {#commitments}

### We’re always watching {#commit-watching}

We check everything you connect around the clock, so a problem doesn’t have to wait until someone happens to look.

### A person responds within 1 hour {#commit-response}

When it’s an incident, our security team takes it on and tells you what’s going on. You’re not left with an alert to figure out by yourself.

### Nothing is left hanging {#commit-resolution}

When we find something to fix, we send you an advisory. Each one is settled in 30 days: fixed, accepted by you as a risk, or closed by us. Your monthly report lists the new ones and the risks you accepted.

### You stay in charge {#commit-control}

We recommend changes; we don’t change your settings. Sensors on your computers do apply patches and keep a security baseline on, such as the firewall.

### People behind it {#commit-people}

Our security operations team is based in Boston, in the US. People sign off on every test and script we run.

### Access to your systems {#commit-access}

Our staff reach your systems only with approval, multi-factor sign-in and logging, and access ends when the work is done.

### Your data {#commit-data}

We keep security data about your systems, hosted on AWS in the United States. It’s encrypted with AES-256 at rest and TLS 1.2 in transit.

### How long we keep it {#commit-retention}

Audit logs for 90 days. Ask us if you need a different period.

### CMMC is our preferred framework {#commit-framework}

Working toward compliance? For CMMC Level 2, we show what we handle, what we share with you and what’s yours, requirement by requirement.

## How we respond {#plan}

### When something needs attention, it’s one of two things {#plan-severity}

- Incident (ours to handle): Something urgent is happening or has happened, such as someone getting into an account. Our security team takes it on. 1 hour to a person responding.
- Advisory (yours to handle): Nothing is under attack. We found something to fix before it becomes a problem, such as a protection that’s switched off. 30 days to fix it or accept the risk.

### What happens in an incident {#plan-incident}

1. We spot it, or you tell us. An alert, our detection engine or a message from you starts it. Your part: Tell us if something looks odd. You don’t have to be sure it’s a problem. security@vex.unmanned.team
2. A person takes it on (within 1 hour). Someone on our security team checks whether it’s real and how serious it is. Your part: Nothing yet. We message you where your signals already go, such as Slack.
3. We find out what happened. We trace how it started, what it touched and whether it’s still going on. Your part: Answer a question if we have one, such as whether a sign-in was you.
4. We stop it with you. We work out the quickest way to contain it, such as locking an account or taking a computer offline, and walk you through it. Your part: Take the step, with us beside you. You stay in charge of your systems.
5. You get back to normal. We help you recover what was affected and check that the problem is gone. Your part: Tell us if anything still isn’t working.
6. We close the gap. We look at what let it happen and write down what we learned. Anything left to fix becomes an advisory. Your part: Fix the advisory or accept the risk.

If your data was involved, we tell you without undue delay, and we report it to regulators where the law requires it.

### What supports our response {#plan-supports}

These run every day, so we notice an incident early and prevent the next one.

#### We keep a record {#plan-logging}

Every signal we raise and every action we take is written down. That record is how we work out what happened, and when.

#### Sensors protect your computers {#operations-security-malware}

A sensor looks after one Mac or Windows computer. It keeps the built-in protection on, installs updates and runs threat scans. It also checks browsers for malicious extensions and collects event logs, so we can see what happened.

#### We send advisories {#plan-advisories}

When we find a way to make you more secure, we tell you what we found, why it matters and the steps to fix it. You can work on it or accept the risk. Accepted risks are listed in your monthly report.

### The formal plan {#plan-formal}

The full wording, for auditors and security teams: roles, breach reporting, exceptions and the rules our own staff follow.

### Purpose {#plan-purpose}

This document establishes the plan for managing information security incidents and events, and offers guidance for employees or incident responders who believe they have discovered, or are responding to, a security incident.

### Scope {#plan-scope}

This policy covers all information security or data privacy events or incidents.

### Incident and event definitions {#plan-definitions}

A security event is an observable occurrence relevant to the confidentiality, availability, integrity, or privacy of company-controlled data, systems or networks.

A security incident is a security event that results in loss or damage to the confidentiality, availability, integrity, or privacy of company-controlled data, systems or networks.

### Incident reporting and documentation {#plan-reporting-documentation}

#### Reporting {#plan-reporting}

If an Unmanned employee, contractor, user, or customer becomes aware of an information security event or incident, possible incident, imminent incident, unauthorized access, policy violation, security weakness, or suspicious activity, they shall immediately report the information by emailing security@vex.unmanned.team.

Reporters should act as good witnesses and behave as if they were reporting a crime. Reports should include specific details about what has been observed or discovered.

#### Documentation {#plan-documentation}

All reported security events, incidents, and response activities shall be documented, organized and adequately protected.

A root cause analysis may be performed on all verified security incidents. A root cause analysis report shall be documented and referenced in the incident ticket. The root cause analysis shall be reviewed by the Head of Security and the engineering lead, who shall determine whether to call a post-mortem meeting.

### Incident response process {#plan-process}

For incidents, the response team will follow an iterative response process designed to investigate, contain exploitation, eradicate the threat, recover systems and services, remediate vulnerabilities, and document a post-mortem report including the lessons learned from the incident.

#### Summary {#plan-process-summary}

- Event reported
- Triage and analysis
- Investigation
- Containment & neutralization (short-term/triage)
- Recovery & vulnerability remediation
- Hardening & detection improvements (lessons learned, long-term response)

#### Detailed {#plan-process-detailed}

- The Head of Security (Incident Manager) or a designee will manage the incident response effort.
- If necessary, a central “War Room” will be designated, which may be a physical or virtual location (such as a dedicated chat channel).
- A recurring Incident Response Meeting will occur at regular intervals until the incident is resolved.
- Legal and executive staff will be informed as required.

#### Incident response meeting agenda {#plan-agenda}

- Update incident ticket and timelines
- Document new Indicators of Compromise (IOCs)
- Perform investigative Q&A
- Apply emergency mitigations
- External reporting and breach reporting
- Plan long-term mitigations
- Document Root Cause Analysis (RCA)
- Additional items as needed

### Special considerations {#plan-special}

#### Internal issues {#plan-internal}

Issues where the malicious actor is an internal employee, contractor, vendor, or partner require sensitive handling. The incident manager shall contact the CEO directly and will not discuss them with other employees. Follow-up must always occur.

#### Compromised communications {#plan-communications}

Incident responders must set up messaging on Unmanned’s internal messaging platform before listing themselves as incident members. If there are IT communication risks, an out-of-band solution will be chosen and communicated to incident responders by cell phone.

#### Root account compromise {#plan-root-account}

If a compromise of a root or top-level administrator account is known or suspected, follow Unmanned’s internal playbook for it.

#### Additional requirements {#plan-requirements}

- Suspected and reported events and incidents shall be documented.
- Suspected incidents shall be assessed and classified as either an event or an incident.
- Incident response shall be performed according to this plan and any associated procedures.
- All incidents shall be formally documented, and a documented root cause analysis shall be performed.
- Incident responders shall collect, store, and preserve incident-related evidence in accordance with industry guidance and best practices such as NIST SP 800-86 ‘Guide to Integrating Forensic Techniques into Incident Response’.
- Suspected and confirmed unauthorized access events shall be reviewed by the Incident Response Team. Breach determinations shall only be made by the CEO and legal counsel in coordination with executive management.
- Unmanned shall promptly and properly notify customers, partners, users, affected parties, and regulatory agencies of relevant incidents or breaches in accordance with its policies, contractual commitments, and regulatory requirements, as determined by the CEO and Legal Counsel.
- This Incident Response Plan shall be reviewed and formally tested at least annually. Results of IR plan testing activities including findings and lessons learned will be formally documented and maintained to support security, compliance and audit requirements.

### External communications and breach reporting {#plan-external}

Legal and executive staff shall confer with technical teams in the event of unauthorized access to company or customer systems, networks, and/or data. Legal staff along with the CEO shall determine if breach reporting or external communications are required. Breaches shall be reported to customers, consumers, data subjects and regulators without undue delay and in accordance with all contractual commitments and applicable legislation.

No personnel may disclose information regarding incidents or potential breaches to any third party or unauthorized person without the approval of legal and/or executive management.

### Mitigation and remediation {#plan-mitigation}

Legal and executive staff shall determine any immediate or long-term mitigations or remedial actions that need to be taken as a result of an incident or breach. In the event that mitigations or remedial actions are needed, executive staff shall direct personnel with respect to planning, communicating and executing those activities.

### Cooperation with customers, data controllers and authorities {#plan-cooperation}

As needed and determined by legal and executive staff, Unmanned shall cooperate with customers, Data Controllers and regulators to fulfill all of its obligations in the event of an incident or data breach.

### Roles and responsibilities {#plan-roles}

Every employee and user of Unmanned’s information resources has responsibilities toward the protection of information assets. The table below establishes the specific responsibilities of the incident responder roles.

#### Response team members {#plan-team}

- 
Head of Security (Incident Manager)

The Incident Manager is the primary and ultimate decision maker during the response period. The Incident Manager is ultimately responsible for resolving the incident and formally closing incident response actions.

These responsibilities include:

- Ensuring the right people from all functions are actively involved as appropriate.
- Communicating status updates to the appropriate person or teams at regular intervals.
- Resolving incidents in the immediate term.
- Determining necessary follow-up actions.
- Assigning follow-up activities to the appropriate people.
- Promptly reporting, in writing to the CEO, incident details that may trigger breach reporting.

- 
Incident Response Team (IRT)

The individuals who have been engaged and are actively working on the incident. All members of the IRT will remain engaged in incident response until the incident is formally resolved, or they are formally dismissed by the Incident Manager.

- 
Engineers (Security and Development)

Qualified engineers will be placed into the on-call rotation and may act as the Incident Manager (if primary resources are not available) or a member of the IRT when engaged to respond to an incident. Engineers are responsible for understanding the technologies and components of the information systems, the security controls in place including logging, monitoring, and alerting tools, appropriate communications channels, incident response protocols, escalation procedures, and documentation requirements. When Engineers are engaged in incident response, they become members of the IRT.

- 
Users

Employees and contractors. Users are responsible for following policies, reporting problems, suspected problems, weaknesses, suspicious activity, and security incidents and events.

- 
Customers

Customers are responsible for reporting problems with their use of Unmanned’s services. Customers are responsible for verifying that reported problems are resolved.

- 
Legal Counsel

Responsible, in conjunction with the CEO and executive management, for determining if an incident presents legal or regulatory exposure as well as whether an incident shall be considered a reportable breach. Counsel shall review and approve in writing all external breach notices before they are sent to any external party.

- 
Executive Management

Responsible, in conjunction with the CEO and Legal Counsel, for determining if an incident shall be considered a reportable breach. An appropriate company officer shall review and approve in writing all external breach notices before they are sent to any external party.

Unmanned shall seek stakeholder consensus when determining whether a breach has occurred. Unmanned’s CEO shall make a final breach determination in the event that consensus cannot be reached.

#### Management commitment {#plan-commitment}

Unmanned management commits to providing the resources, tools and training needed to reasonably respond to identified security events and incidents with the potential to adversely affect Unmanned or its customers.

### Exceptions {#plan-exceptions}

Requests for an exception to this Policy must be submitted to and approved by the Head of Security. Exceptions shall be documented.

### Violations and enforcement {#plan-violations}

Any known violations of this policy should be reported to the Head of Security. Violations of this policy may result in immediate withdrawal or suspension of system and network privileges and/or disciplinary action in accordance with company procedures up to and including termination of employment.

### How our platform supports this plan {#plan-platform}

Unmanned runs its own security platform on its own systems. It reads alerts from the services Unmanned connects to it, investigates each signal and decides whether it is real. Within the permissions Unmanned has set, it can contain an affected account or device.

Every signal the platform raises and every action it takes is written to its audit history, which can inform the incident record and any root cause analysis.

### Logging and monitoring {#operations-security-logging}

Production infrastructure shall be configured to produce detailed logs appropriate to the function served by the system or device. Event logs recording user activities, exceptions, faults and information security events shall be produced, kept and reviewed through manual or automated processes as needed. Appropriate alerts shall be configured for events that represent a significant threat to the confidentiality, availability or integrity of production systems or Confidential data.

Logging should meet the following criteria for production applications and supporting infrastructure:

- Log user log-in and log-out.
- Log CRUD (create, read, update, delete) operations on application and system users and objects.
- Log security settings changes (including disabling or modifying of logging).
- Log application owner or administrator access to customer data (i.e. Access Transparency).
- Logs must include user ID, IP address, valid timestamp, type of action performed, and object of this action.
- Logs must be stored for at least 1 year, and should not contain sensitive data or payloads.

#### Protection of log information {#operations-security-log-protection}

Logging facilities and log information shall be protected against tampering and unauthorized access.

#### Administrator and operator logs {#operations-security-admin-logs}

System administrator and system operator activities shall be logged and reviewed and/or alerted in accordance with the system classification and criticality.

#### Clock synchronization {#operations-security-clocks}

The clocks of all relevant information processing systems within an organization or security domain shall be synchronized to network time servers using reputable time sources.

#### File integrity monitoring and intrusion detection {#operations-security-file-integrity}

Production systems shall be configured to monitor, log, and self-repair and/or alert on suspicious changes to critical system files where feasible.

Alerts shall be configured for suspicious conditions and engineers shall review logs on a regular basis.

Unauthorized intrusions and access attempts or changes to Unmanned’s systems shall be investigated and remediated in accordance with the Incident Response Plan.

## What we connect to {#connect}

### Microsoft 365 {#connect-microsoft}

An app registration with Microsoft Graph application permissions, to monitor and respond to security events. Setup guide: /docs/microsoft.html

### Google Workspace {#connect-google}

Domain-wide access for our service account, with the scopes listed in the guide. Setup guide: /docs/google.html

### Azure {#connect-azure}

Read-only access to your subscriptions, to inventory cloud resources. Setup guide: /docs/azure.html

### AWS {#connect-aws}

A read-only IAM role (SecurityAudit and S3 read-only), to monitor security findings and inventory resources. Setup guide: /docs/aws.html

### GitHub {#connect-github}

A fine-grained token with read access to your repositories, to scan them for security flaws. Setup guide: /docs/github.html

### Okta {#connect-okta}

An API token, to read your System Log. Setup guide: /docs/okta.html

### JumpCloud {#connect-jumpcloud}

Monitoring of identities, sign-in activity, security alerts, audit logs and security settings. Setup guide: /docs/jumpcloud.html

### Level {#connect-level}

An API key, to receive alerts from your devices. Setup guide: /docs/level.html

### Cloudflare {#connect-cloudflare}

An account API token with read and edit access to your Cloudflare resources. Setup guide: /docs/cloudflare.html

### Square {#connect-square}

Your personal access token, to watch for new team members, disputes, card changes and bank account activity. Setup guide: /docs/square.html

### Shopify {#connect-shopify}

A custom app with read access to your store’s products, orders, customers and content. Setup guide: /docs/shopify.html

### HubSpot {#connect-hubspot}

A private app with read access to your account’s security activity and security health. Setup guide: /docs/hubspot.html

### Ramp {#connect-ramp}

An app with read access to cards, to watch for new or changed cards. Setup guide: /docs/ramp.html

### Constant Contact {#connect-constantcontact}

An OAuth app with access to your account, contacts and campaigns. Setup guide: /docs/constantcontact.html

### GoDaddy {#connect-godaddy}

An API key, to monitor your domains’ expiry, transfer lock and email records. Setup guide: /docs/godaddy.html

### Orca Security {#connect-orca}

An API token, to read alerts, assets and cloud accounts. Setup guide: /docs/orca.html

### Slack (where we send alerts and tickets) {#connect-slack}

Signals and conversations with our analysts in your workspace. Setup guide: /docs/slack.html

### Microsoft Teams (where we send alerts and tickets) {#connect-teams}

A workflow webhook, so new signals post to a channel you choose. Setup guide: /docs/teams.html

### Jira (where we send alerts and tickets) {#connect-jira}

A scoped API token that reads and creates work items, to open tickets in one project. Setup guide: /docs/jira.html

### Rapid7 InsightIDR (where we send alerts and tickets) {#connect-rapid7}

A custom logs webhook, so new signals arrive as raw logs. Setup guide: /docs/rapid7.html

## What we detect {#watch}

### Alerts {#watch-alerts}

Every 5 minutes. We pull in what each connected service flags by itself, such as a risky sign-in, malware or a leaked key.

### Events {#watch-events}

Every 10 minutes. We collect the activity behind those alerts: who signed in, what changed and when.

### Detection engine {#watch-engine}

Every 30 minutes. We read the latest activity from everything you connect and look for signs that someone actually got in.

### Posture scans {#watch-posture}

Every 12 hours. We check how your services are set up, and which protections are missing or switched off.

### Identity sync {#watch-identity}

Every 24 hours. We update the list of who has an account in each service, so a new one doesn’t go unnoticed.

### Pen tests {#watch-pentest}

Every 24 hours. We test your websites the way an attacker would and report the weak spots we find.

### Auto close {#watch-autoclose}

Every 24 hours. We go through open advisories and close the ones that no longer show up, so your list stays current.

## How we report {#report}

### Your monthly report {#watch-report}

- It comes to you. It goes to every admin on your account by email. You don’t have to ask for it or sign in to see it.
- Written in plain words. The summary says what happened, what it touched and what was done about it.
- Names, not just numbers. The risks you accepted and the new things to fix are each listed, with where we found them.
- A question? Just reply. Your reply goes to our team.

## Compliance {#cmmc}

### How we help you stay compliant {#cmmc-help}

- We do the daily work. Monitoring, incident response and regular checks are what most frameworks ask for. They’re already running for you.
- We keep the record. Every signal we raise and every action we take is written down, so there’s something to show an auditor.
- You see what’s left. The list below shows who does what for every objective, so you know what’s yours.

### Incident response (IR) {#cmmc-incident-response}

How an organization prepares for, detects, handles and reports security incidents, with how Unmanned supports each step.

#### IR.L2-3.6.1 Incident handling {#ir-l2-3-6-1}

Establish an operational incident-handling capability for organizational systems that includes preparation, detection, analysis, containment, recovery, and user response activities.

##### IR.L2-3.6.1[a] An operational incident-handling capability is established {#ir-l2-3-6-1-a}

We do it together. Determine if an operational incident-handling capability is established.

The organization establishes an incident-handling capability: a written incident response plan, named roles, a way for anyone to report an incident and the tools and training needed to respond. The plan applies to every system that handles CUI.

Unmanned provides much of the capability. Its US-based security operations center works signals around the clock with people and AI, and every signal is triaged immediately. The response times are 1 hour for critical items and 24 hours for high and medium items. The organization can turn individual Unmanned responses on or off in settings, and each change is recorded in the audit history.

The organization names its own incident lead and keeps the contact details current. The response plan on this page is Unmanned’s own, and the organization keeps its own plan for its part.

##### IR.L2-3.6.1[b] The incident-handling capability includes preparation {#ir-l2-3-6-1-b}

We do it together. Determine if the operational incident-handling capability includes preparation.

The organization prepares for incidents. It keeps the incident plan and contact list current, trains the people who have a role, keeps the tools it needs ready and makes sure logs are available when needed.

Unmanned is prepared on the organization’s behalf: it collects alerts every 5 minutes and event logs every 10 minutes, keeps an audit history for 90 days by default and, if the optional backup is on, holds copies of its Google and Microsoft files.

##### IR.L2-3.6.1[c] The incident-handling capability includes detection {#ir-l2-3-6-1-c}

We do it. Determine if the operational incident-handling capability includes detection.

The organization detects incidents through monitoring, alerts and reports from people. Anyone who sees something suspicious reports it right away.

Unmanned detects continuously. It collects security alerts every 5 minutes, reviews the last 15 minutes of activity every 15 minutes for clear signs of a breach and scans public exposures every 24 hours.

##### IR.L2-3.6.1[d] The incident-handling capability includes analysis {#ir-l2-3-6-1-d}

We do it. Determine if the operational incident-handling capability includes analysis.

The organization analyzes each suspected incident to decide whether it is real, how serious it is and what it affects, and records the result.

Unmanned investigates signals that need it. The investigation is read-only: it searches the last 12 hours of audit and event logs, queries the organization’s connected services and records each finding on the signal. Unmanned then estimates how likely it is that the activity is a real threat. A signal that looks likely to be real stays open with a due time for people in the security operations center. One that looks unlikely is closed by Unmanned and stays on the record. Duplicate signals are recognized and not worked twice.

##### IR.L2-3.6.1[e] The incident-handling capability includes containment {#ir-l2-3-6-1-e}

We do it together. Determine if the operational incident-handling capability includes containment.

The organization contains an incident to limit the damage, for example by disabling an account, isolating a device or blocking an address, and records what was done and when.

Unmanned recommends containment steps for the organization to review, and records its recommendations on the signal. The organization carries out containment in its own systems.

##### IR.L2-3.6.1[f] The incident-handling capability includes recovery {#ir-l2-3-6-1-f}

We do it together. Determine if the operational incident-handling capability includes recovery.

The organization recovers from an incident by removing the cause, restoring systems and data and confirming that they work normally. Recovery is checked before systems return to service.

If the organization turns on the optional backup, Unmanned takes backups of its Google and Microsoft files every day at 5:30 PM EST, kept for 90 days by default and encrypted at rest, which supports restoring files. Only admins on the organization’s account can reach them, only through the Unmanned app.

##### IR.L2-3.6.1[g] The incident-handling capability includes user response activities {#ir-l2-3-6-1-g}

We do it together. Determine if the operational incident-handling capability includes user response activities.

The organization includes the people affected in the response: telling users what happened and what to do, helping them recover and learning from what they report.

Unmanned sends each signal and its updates to the notification channels the organization has connected, such as Slack, Microsoft Teams or Jira, and a sensor can show a notice on a user’s computer.

#### IR.L2-3.6.2 Incident reporting {#ir-l2-3-6-2}

Track, document, and report incidents to designated officials and/or authorities both internal and external to the organization.

##### IR.L2-3.6.2[a] Incidents are tracked {#ir-l2-3-6-2-a}

We do it together. Determine if incidents are tracked.

The organization tracks every incident from the time it is reported until it is closed, using a ticket or incident record with an owner and a status.

Unmanned tracks each signal with its status and due time, and its monthly report lists what is resolved, accepted as a risk and outstanding. Notices can also be sent to Jira.

##### IR.L2-3.6.2[b] Incidents are documented {#ir-l2-3-6-2-b}

We do it together. Determine if incidents are documented.

The organization documents each incident: what happened, how it was found, what was affected, what was done and what was learned. A written record is kept for at least one (1) year, or longer if contracts require.

Unmanned records each step of an investigation on the signal and writes its actions to the audit history, which is kept for 90 days by default.

##### IR.L2-3.6.2[c] Authorities to whom incidents are to be reported are identified {#ir-l2-3-6-2-c}

Yours. Determine if authorities to whom incidents are to be reported are identified.



##### IR.L2-3.6.2[d] Organizational officials to whom incidents are to be reported are identified {#ir-l2-3-6-2-d}

We do it together. Determine if organizational officials to whom incidents are to be reported are identified.

The organization identifies the officials who must be told of an incident and in what order, including the security lead, executive management and legal counsel.

Unmanned sends its notices to the channels the organization has connected, so the right people are told.

##### IR.L2-3.6.2[e] Identified authorities are notified of incidents {#ir-l2-3-6-2-e}

We do it together. Determine if identified authorities are notified of incidents.

The organization notifies the identified authorities of an incident within the time required, and records when and how.

Unmanned’s audit history, signals and monthly report give the organization the facts it needs for a report. The organization makes the report.

##### IR.L2-3.6.2[f] Identified organizational officials are notified of incidents {#ir-l2-3-6-2-f}

We do it together. Determine if identified organizational officials are notified of incidents.

The organization notifies the identified officials of an incident on the schedule in the incident response plan, and records that it was done.

Unmanned raises critical items with a 1-hour due time and high and medium items with a 24-hour due time, so officials can be told quickly.

#### IR.L2-3.6.3 Incident response testing {#ir-l2-3-6-3}

Test the organizational incident response capability.

##### IR.L2-3.6.3[a] The incident response capability is tested {#ir-l2-3-6-3-a}

We do it together. Determine if the incident response capability is tested.

The organization tests its incident response capability at least once every twelve (12) months, for example with a tabletop exercise, and records the results and improvements.

Unmanned’s security operations center works real signals every day, and Unmanned can supply real examples from the audit history and signals for an exercise.

### Access control (AC) {#cmmc-access-control}

How an organization limits who and what can reach its systems and data, with where Unmanned helps.

#### AC.L2-3.1.1 Authorized access control {#ac-l2-3-1-1}

Limit system access to authorized users, processes acting on behalf of authorized users, and devices (including other systems).

##### AC.L2-3.1.1[a] Authorized users are identified {#ac-l2-3-1-1-a}

We do it together. Determine if authorized users are identified.

The organization keeps a list of everyone authorized to use its systems, including employees, contractors and service providers. Each account belongs to one named person, and a person is added only after the approval steps in the access management procedure.

Unmanned lists the user accounts it finds in Google, Microsoft and JumpCloud every hour, so the organization can compare that list with its own list of authorized users and notice accounts nobody approved.

The security lead reviews the list at least once every quarter.

##### AC.L2-3.1.1[b] Processes acting on behalf of authorized users are identified {#ac-l2-3-1-1-b}

We do it together. Determine if processes acting on behalf of authorized users are identified.

The organization identifies the processes that act on behalf of users, such as service accounts, scheduled jobs, integrations and automation tokens. Each has a named owner and a stated purpose.

Unmanned’s list of identities covers the user accounts that Google, Microsoft and JumpCloud report, and it flags privileged directory binding accounts in JumpCloud, which are used by systems and not by people. Unmanned’s own access to connected services uses just-in-time credentials.

##### AC.L2-3.1.1[c] Authorized devices are identified {#ac-l2-3-1-1-c}

We do it together. Determine if devices (and other systems) authorized to connect to the system are identified.

The organization keeps an inventory of the devices and other systems that are authorized to connect to its systems. A device is added to the inventory before it is allowed to connect.

Unmanned lists the devices that its connected services and sensors report every hour. Each sensor reports under its own token, so Unmanned can tell devices apart. A device that appears in the list and not in the organization’s own inventory is a lead to investigate.

The security lead compares the two lists at least once every quarter.

##### AC.L2-3.1.1[d] System access is limited to authorized users {#ac-l2-3-1-1-d}

We do it together. Determine if system access is limited to authorized users.

The organization limits system access to authorized users. Access requires a unique account, accounts are created only through approved requests, and access that is no longer needed is removed. Anonymous and shared accounts are not allowed for CUI systems.

Unmanned flags settings and accounts that weaken this rule, including users excluded from multifactor authentication, accounts that are no longer used and legacy sign-in that is not blocked. These are recommendations for the organization to review. Unmanned does not change identity settings itself.

##### AC.L2-3.1.1[e] System access is limited to processes acting on behalf of authorized users {#ac-l2-3-1-1-e}

We do it together. Determine if system access is limited to processes acting on behalf of authorized users.

The organization limits access for service accounts and other processes to what the process needs and to the users or systems that authorized it. Tokens and keys are issued for one purpose, are not shared and are reviewed with the access reviews.

Unmanned flags service accounts and application grants that look too broad, such as unrestricted user consent to applications, and reports them for review. Unmanned itself uses just-in-time credentials whenever it pulls data from one of the organization’s systems.

##### AC.L2-3.1.1[f] System access is limited to authorized devices {#ac-l2-3-1-1-f}

We do it together. Determine if system access is limited to authorized devices (including other systems).

The organization limits access to systems to authorized devices, including other systems. Devices are enrolled before they connect, and unmanaged or unknown devices are blocked or limited to low-risk services.

Unmanned enforces a security baseline on computers that run a sensor once a month and lists the devices it finds, including ones the organization may not know about. Blocking an unknown device is done in the organization’s own identity or network tools.

#### AC.L2-3.1.2 Transaction and function control {#ac-l2-3-1-2}

Limit system access to the types of transactions and functions that authorized users are permitted to execute.

##### AC.L2-3.1.2[a] Permitted transactions and functions are defined {#ac-l2-3-1-2-a}

We do it together. Determine if the types of transactions and functions that authorized users are permitted to execute are defined.

The organization defines the transactions and functions each type of user may perform in each system, using roles. Roles are written down and describe what a person in that role can read, change, approve and administer.

Unmanned does not define roles in the organization’s systems. It reports the administrator and other privileged accounts it finds, which helps the organization check that the roles in use match the roles it defined.

##### AC.L2-3.1.2[b] System access is limited to the defined transactions and functions {#ac-l2-3-1-2-b}

We do it together. Determine if system access is limited to the defined types of transactions and functions for authorized users.

The organization configures each system so that users can perform only the transactions and functions assigned to their role. Access outside the role needs a documented approval.

Unmanned flags accounts with more privilege than expected, such as too many global or super administrators and multiple users with sudo rights. The organization decides what to change.

#### AC.L2-3.1.3 Control CUI flow {#ac-l2-3-1-3}

Control the flow of CUI in accordance with approved authorizations.

##### AC.L2-3.1.3[a] Information flow control policies are defined {#ac-l2-3-1-3-a}

Yours. Determine if information flow control policies are defined.



##### AC.L2-3.1.3[b] Methods and enforcement mechanisms for controlling CUI flow are defined {#ac-l2-3-1-3-b}

We do it together. Determine if methods and enforcement mechanisms for controlling the flow of CUI are defined.

The organization defines the methods that enforce its flow rules, such as network segmentation, email and web filtering, data loss prevention, sharing settings and encryption. Each method has an owner.

Optional backups are available only to admins on the organization’s account and only through the Unmanned app, and every download is audited. The organization defines the enforcement methods for its own systems.

##### AC.L2-3.1.3[c] Sources and destinations for CUI are identified {#ac-l2-3-1-3-c}

We do it together. Determine if designated sources and destinations (e.g., networks, individuals, and devices) for CUI within the system and between interconnected systems are identified.

The organization identifies where CUI may start and where it may go, inside the system and between interconnected systems, including people, networks and devices. Connections to other organizations are listed.

Unmanned lists the services it is connected to and the devices it can see, which gives the organization a starting list of sources and destinations. Unmanned pulls data from connected systems with just-in-time credentials.

##### AC.L2-3.1.3[d] Authorizations for controlling CUI flow are defined {#ac-l2-3-1-3-d}

Yours. Determine if authorizations for controlling the flow of CUI are defined.



##### AC.L2-3.1.3[e] Approved authorizations for controlling CUI flow are enforced {#ac-l2-3-1-3-e}

We do it together. Determine if approved authorizations for controlling the flow of CUI are enforced.

The organization enforces the approved authorizations with technical controls where it can and with review where it cannot. Flows that were not approved are blocked or investigated.

Unmanned flags new applications and new connections that raise a security concern, so an unapproved destination can be noticed. Blocking is done in the organization’s own tools.

#### AC.L2-3.1.4 Separation of duties {#ac-l2-3-1-4}

Separate the duties of individuals to reduce the risk of malevolent activity without collusion.

##### AC.L2-3.1.4[a] Duties requiring separation are defined {#ac-l2-3-1-4-a}

We do it together. Determine if the duties of individuals requiring separation are defined.

The organization defines the duties that must be done by different people to reduce the risk of misuse, such as requesting versus approving access, writing versus releasing code and administering versus reviewing a system.

Unmanned does not define the organization’s duties. Its list of administrator accounts shows who holds the most powerful roles, which helps decide where separation matters most.

##### AC.L2-3.1.4[b] Responsibilities for separated duties are assigned to separate individuals {#ac-l2-3-1-4-b}

We do it together. Determine if responsibilities for duties that require separation are assigned to separate individuals.

The organization assigns each separated duty to a different person. No one person may both initiate and approve the same sensitive action, and the assignments are written in the access matrix.

Unmanned records who owns each requirement in its compliance view, so the owner of a control can be kept separate from the person who reviews it.

##### AC.L2-3.1.4[c] Access privileges for separated duties are granted to separate individuals {#ac-l2-3-1-4-c}

We do it together. Determine if access privileges that enable individuals to exercise the duties that require separation are granted to separate individuals.

The organization grants the access that goes with each separated duty to different people. When someone changes roles, access for the old duty is removed before access for the new duty is granted.

Unmanned flags accounts holding unusually broad privileges and users excluded from multifactor authentication, which are common signs that duties are not separated. The organization reviews and corrects them.

#### AC.L2-3.1.5 Least privilege {#ac-l2-3-1-5}

Employ the principle of least privilege, including for specific security functions and privileged accounts.

##### AC.L2-3.1.5[a] Privileged accounts are identified {#ac-l2-3-1-5-a}

We do it together. Determine if privileged accounts are identified.

The organization identifies all privileged accounts, including administrators, root and super users, service accounts with elevated rights and break-glass accounts. The list is kept current and has an owner.

Unmanned finds privileged accounts in Microsoft, Google and JumpCloud every hour and flags too many global or super administrators, passwordless administrator rights and privileged directory binding accounts.

##### AC.L2-3.1.5[b] Access to privileged accounts follows least privilege {#ac-l2-3-1-5-b}

We do it together. Determine if access to privileged accounts is authorized in accordance with the principle of least privilege.

The organization grants privileged access only to people whose job needs it, only for the systems they manage and only for as long as they need it. Each grant is approved and recorded.

Unmanned reports when the number of administrators is higher than expected and when accounts go unused. These are recommendations for the organization to act on.

##### AC.L2-3.1.5[c] Security functions are identified {#ac-l2-3-1-5-c}

We do it together. Determine if security functions are identified.

The organization identifies the security functions in its systems, such as configuring logging, managing accounts, changing firewall rules, managing keys and turning protections on or off. They are listed for each system.

Unmanned does not list the organization’s security functions. Its collection of audit events from connected services includes changes to security settings where the service records them.

##### AC.L2-3.1.5[d] Access to security functions follows least privilege {#ac-l2-3-1-5-d}

We do it together. Determine if access to security functions is authorized in accordance with the principle of least privilege.

The organization limits access to security functions to the smallest group that needs it, and reviews that group at least once every quarter.

Unmanned flags administrator accounts that are broader than expected and records its own actions in the Unmanned audit history.

#### AC.L2-3.1.6 Non-privileged account use {#ac-l2-3-1-6}

Use non-privileged accounts or roles when accessing nonsecurity functions.

##### AC.L2-3.1.6[a] Nonsecurity functions are identified {#ac-l2-3-1-6-a}

Yours. Determine if nonsecurity functions are identified.



##### AC.L2-3.1.6[b] Users must use non-privileged accounts for nonsecurity functions {#ac-l2-3-1-6-b}

We do it together. Determine if users are required to use non-privileged accounts or roles when accessing nonsecurity functions.

People with privileged accounts use a separate standard account for everyday work, wherever the system allows it. Administrator accounts are not used for email or browsing.

Unmanned’s list of identities shows which accounts hold privileged roles, so the organization can check that those people also have a separate standard account. Unmanned also flags users with passwordless administrator rights.

#### AC.L2-3.1.7 Privileged functions {#ac-l2-3-1-7}

Prevent non-privileged users from executing privileged functions and capture the execution of such functions in audit logs.

##### AC.L2-3.1.7[a] Privileged functions are defined {#ac-l2-3-1-7-a}

We do it together. Determine if privileged functions are defined.

The organization defines which functions are privileged in each system, for example creating accounts, changing permissions, reading all data, changing configuration and running code as root.

Unmanned does not define the organization’s privileged functions. It runs its own privileged maintenance through sensors using scripts that a person in the Unmanned security operations center signs off on before they run.

##### AC.L2-3.1.7[b] Non-privileged users are defined {#ac-l2-3-1-7-b}

We do it together. Determine if non-privileged users are defined.

The organization defines which users are non-privileged: everyone who has not been given an administrator or elevated role. Non-privileged status is the default for every new account.

Unmanned’s list of identities shows each account and the privileged roles it holds, so the organization can see who is and is not privileged.

##### AC.L2-3.1.7[c] Non-privileged users are prevented from executing privileged functions {#ac-l2-3-1-7-c}

We do it together. Determine if non-privileged users are prevented from executing privileged functions.

The organization configures its systems so that non-privileged users cannot run privileged functions. Elevation requires an approved role and, where possible, multifactor authentication.

Unmanned flags the settings that weaken this, such as passwordless sudo, multiple sudo users and privileged accounts without multifactor authentication. The organization decides what to change.

##### AC.L2-3.1.7[d] The execution of privileged functions is captured in audit logs {#ac-l2-3-1-7-d}

We do it together. Determine if the execution of privileged functions is captured in audit logs.

The organization logs the execution of privileged functions, including who did it, what was done, when and from where, and keeps the logs as set out in the audit policy.

Unmanned collects event logs from connected services every 10 minutes and endpoint events from sensors every 5 minutes, and it records each of its own actions in its audit history.

#### AC.L2-3.1.8 Unsuccessful logon attempts {#ac-l2-3-1-8}

Limit unsuccessful logon attempts.

##### AC.L2-3.1.8[a] The means of limiting unsuccessful logon attempts is defined {#ac-l2-3-1-8-a}

We do it together. Determine if the means of limiting unsuccessful logon attempts is defined.

The organization defines how it limits unsuccessful logon attempts. After no more than six (6) failed attempts an account is locked for a set time or until an administrator unlocks it.

Unmanned does not set lockout rules in the organization’s identity services. Where a connected source provides sign-in events, such as Okta, Unmanned collects them so that repeated failures can be seen and investigated.

##### AC.L2-3.1.8[b] The defined means of limiting unsuccessful logon attempts is implemented {#ac-l2-3-1-8-b}

We do it together. Determine if the defined means of limiting unsuccessful logon attempts is implemented.

The organization configures its identity services and systems to enforce the lockout rule, and checks at least once every twelve (12) months that the setting is still in place.

Unmanned’s security operations center reviews the audit and sign-in events that connected services provide, and repeated failed sign-ins appear where a source records them.

#### AC.L2-3.1.9 Privacy and security notices {#ac-l2-3-1-9}

Provide privacy and security notices consistent with applicable CUI rules.

##### AC.L2-3.1.9[a] Required privacy and security notices are identified {#ac-l2-3-1-9-a}

Yours. Determine if privacy and security notices required by CUI-specified rules are identified, consistent, and associated with the specific CUI category.



##### AC.L2-3.1.9[b] Privacy and security notices are displayed {#ac-l2-3-1-9-b}

Yours. Determine if privacy and security notices are displayed.



#### AC.L2-3.1.10 Session lock {#ac-l2-3-1-10}

Use session lock with pattern-hiding displays to prevent access and viewing of data after a period of inactivity.

##### AC.L2-3.1.10[a] The period of inactivity before session lock is defined {#ac-l2-3-1-10-a}

Yours. Determine if the period of inactivity after which the system initiates a session lock is defined.



##### AC.L2-3.1.10[b] A session lock prevents access and viewing of data after the period of inactivity {#ac-l2-3-1-10-b}

Yours. Determine if access to the system and viewing of data is prevented by initiating a session lock after the defined period of inactivity.



##### AC.L2-3.1.10[c] Previously visible information is concealed by a pattern-hiding display {#ac-l2-3-1-10-c}

Yours. Determine if previously visible information is concealed via a pattern-hiding display after the defined period of inactivity.



#### AC.L2-3.1.11 Session termination {#ac-l2-3-1-11}

Terminate (automatically) a user session after a defined condition.

##### AC.L2-3.1.11[a] Conditions requiring a session to end are defined {#ac-l2-3-1-11-a}

Yours. Determine if conditions requiring a user session to terminate are defined.



##### AC.L2-3.1.11[b] A user session ends automatically when a defined condition occurs {#ac-l2-3-1-11-b}

Yours. Determine if a user session is automatically terminated after any of the defined conditions occur.



#### AC.L2-3.1.12 Control remote access {#ac-l2-3-1-12}

Monitor and control remote access sessions.

##### AC.L2-3.1.12[a] Remote access sessions are permitted {#ac-l2-3-1-12-a}

We do it together. Determine if remote access sessions are permitted.

The organization decides which remote access is permitted, who may use it and for what purpose. Remote access is allowed only through approved methods and only with approval.

Unmanned staff who reach the organization’s systems do so with approval, multifactor authentication and logging.

##### AC.L2-3.1.12[b] The types of permitted remote access are identified {#ac-l2-3-1-12-b}

We do it together. Determine if the types of permitted remote access are identified.

The organization lists the types of remote access it permits, such as virtual private network, remote desktop, cloud administration consoles and vendor support sessions.

Unmanned’s list of connected sources shows the cloud services through which remote administration is possible.

##### AC.L2-3.1.12[c] Remote access sessions are controlled {#ac-l2-3-1-12-c}

We do it together. Determine if remote access sessions are controlled.

The organization controls remote access through authentication, authorization and session limits. Access that is not needed is removed.

Unmanned flags weaknesses that make remote access riskier, such as accounts without multifactor authentication and sign-in that is not restricted by location.

##### AC.L2-3.1.12[d] Remote access sessions are monitored {#ac-l2-3-1-12-d}

We do it. Determine if remote access sessions are monitored.

The organization monitors remote access sessions and reviews the records for unusual activity.

Unmanned collects audit events from connected services every 10 minutes, and its security operations center reviews them. Sign-ins made remotely appear where a source records them, such as Okta. A review of recent activity for signs of a breach runs every 15 minutes.

#### AC.L2-3.1.13 Remote access confidentiality {#ac-l2-3-1-13}

Employ cryptographic mechanisms to protect the confidentiality of remote access sessions.

##### AC.L2-3.1.13[a] Cryptographic mechanisms for remote access confidentiality are identified {#ac-l2-3-1-13-a}

We do it together. Determine if cryptographic mechanisms to protect the confidentiality of remote access sessions are identified.

The organization identifies the cryptographic mechanisms that protect remote access sessions, such as TLS, IPsec and SSH, and the approved versions and settings.

Unmanned’s own connections are encrypted in transit with TLS 1.2. The organization identifies the mechanisms used for its own remote access.

##### AC.L2-3.1.13[b] Cryptographic mechanisms to protect remote access confidentiality are implemented {#ac-l2-3-1-13-b}

We do it together. Determine if cryptographic mechanisms to protect the confidentiality of remote access sessions are implemented.

The organization requires encryption for every remote access session and blocks sessions that cannot be encrypted.

Unmanned encrypts data in transit when it pulls data from the organization’s systems. The organization is responsible for encryption on its own remote access paths.

#### AC.L2-3.1.14 Remote access routing {#ac-l2-3-1-14}

Route remote access via managed access control points.

##### AC.L2-3.1.14[a] Managed access control points are identified and implemented {#ac-l2-3-1-14-a}

We do it together. Determine if managed access control points are identified and implemented.

The organization identifies the managed access control points through which remote access passes, such as a virtual private network gateway, a zero-trust access service or a remote desktop gateway, and puts them in place.

Unmanned does not provide access control points. Its public exposure scan, every 24 hours, can show web-facing remote access portals on the domains Unmanned learns about from connected services.

##### AC.L2-3.1.14[b] Remote access is routed through managed network access control points {#ac-l2-3-1-14-b}

We do it together. Determine if remote access is routed through managed network access control points.

The organization routes all remote access through the managed access control points. Direct access to internal systems from the internet is not allowed.

Unmanned’s public exposure scan can show web-facing services that are reachable directly, which helps the organization find access that bypasses the managed points.

#### AC.L2-3.1.15 Remote privileged commands {#ac-l2-3-1-15}

Authorize remote execution of privileged commands and remote access to security-relevant information.

##### AC.L2-3.1.15[a] Privileged commands authorized for remote execution are identified {#ac-l2-3-1-15-a}

We do it together. Determine if privileged commands authorized for remote execution are identified.

The organization identifies the privileged commands that may be run remotely, and who may run them. Everything else is not allowed to run remotely.

Unmanned runs privileged maintenance on computers through the sensor using scripts that Unmanned manages.

##### AC.L2-3.1.15[b] Security-relevant information authorized for remote access is identified {#ac-l2-3-1-15-b}

We do it together. Determine if security-relevant information authorized to be accessed remotely is identified.

The organization identifies the security-relevant information that may be viewed remotely, such as logs, configuration and alerts, and who may view it.

Only admins on the organization’s account can reach files that Unmanned stores, and only through the Unmanned app. Downloads are audited.

##### AC.L2-3.1.15[c] Execution of the identified privileged commands by remote access is authorized {#ac-l2-3-1-15-c}

We do it together. Determine if the execution of the identified privileged commands via remote access is authorized.

The organization authorizes each remote execution of privileged commands, in advance or through an approved procedure, and records it.

A person in the Unmanned security operations center signs off on scripts before they run through a sensor. Unmanned records each action it runs in its audit history.

##### AC.L2-3.1.15[d] Remote access to the identified security-relevant information is authorized {#ac-l2-3-1-15-d}

We do it together. Determine if access to the identified security-relevant information via remote access is authorized.

The organization authorizes each person who can view security-relevant information remotely, and removes the authorization when it is no longer needed.

In the Unmanned app, access to the organization’s files is limited to admins on the organization’s account and is audited.

#### AC.L2-3.1.16 Wireless access authorization {#ac-l2-3-1-16}

Authorize wireless access prior to allowing such connections.

##### AC.L2-3.1.16[a] Wireless access points are identified {#ac-l2-3-1-16-a}

Yours. Determine if wireless access points are identified.



##### AC.L2-3.1.16[b] Wireless access is authorized before connections are allowed {#ac-l2-3-1-16-b}

Yours. Determine if wireless access is authorized prior to allowing such connections.



#### AC.L2-3.1.17 Wireless access protection {#ac-l2-3-1-17}

Protect wireless access using authentication and encryption.

##### AC.L2-3.1.17[a] Wireless access is protected using authentication {#ac-l2-3-1-17-a}

Yours. Determine if wireless access to the system is protected using authentication.



##### AC.L2-3.1.17[b] Wireless access is protected using encryption {#ac-l2-3-1-17-b}

Yours. Determine if wireless access to the system is protected using encryption.



#### AC.L2-3.1.18 Mobile device connection {#ac-l2-3-1-18}

Control connection of mobile devices.

##### AC.L2-3.1.18[a] Mobile devices that handle CUI are identified {#ac-l2-3-1-18-a}

We do it together. Determine if mobile devices that process, store, or transmit CUI are identified.

The organization identifies every mobile device that processes, stores or transmits CUI, including phones, tablets and laptops, and who uses each.

Unmanned lists the devices its connected services and sensors report each hour. Mobile devices appear when a connected service reports them.

##### AC.L2-3.1.18[b] Mobile device connections are authorized {#ac-l2-3-1-18-b}

We do it together. Determine if mobile device connections are authorized.

The organization authorizes each mobile device before it connects to systems that hold CUI. Personal devices need explicit approval and enrollment.

Unmanned does not approve devices. It lists the devices it finds, including ones the organization may not know about.

##### AC.L2-3.1.18[c] Mobile device connections are monitored and logged {#ac-l2-3-1-18-c}

We do it together. Determine if mobile device connections are monitored and logged.

The organization monitors and logs mobile device connections to its systems and reviews the records.

Unmanned collects audit events from connected services every 10 minutes, which show devices that connect where the source records them.

#### AC.L2-3.1.19 Encrypt CUI on mobile {#ac-l2-3-1-19}

Encrypt CUI on mobile devices and mobile computing platforms.

##### AC.L2-3.1.19[a] Mobile devices handling CUI are identified for encryption {#ac-l2-3-1-19-a}

We do it together. Determine if mobile devices and mobile computing platforms that process, store, or transmit CUI are identified.

The organization identifies the mobile devices and mobile computing platforms that process, store or transmit CUI, so that encryption can be required on each.

Unmanned’s hourly device list helps the organization keep this list complete.

##### AC.L2-3.1.19[b] CUI on identified mobile devices is encrypted {#ac-l2-3-1-19-b}

We do it together. Determine if encryption is employed to protect CUI on identified mobile devices and mobile computing platforms.

The organization requires full-device or container encryption on every identified mobile device and does not allow CUI on a device that cannot be encrypted.

On Macs, Unmanned reports whether disk encryption (FileVault) is on and does not turn it on itself. The organization acts on what Unmanned reports.

#### AC.L2-3.1.20 External connections {#ac-l2-3-1-20}

Verify and control/limit connections to and use of external systems.

##### AC.L2-3.1.20[a] Connections to external systems are identified {#ac-l2-3-1-20-a}

We do it together. Determine if connections to external systems are identified.

The organization identifies the connections between its systems and external systems, including cloud services, partners and service providers, and records the purpose of each.

Unmanned lists the sources it is connected to. New applications and systems appear in Unmanned’s asset inventory and are flagged whenever they raise a security concern.

##### AC.L2-3.1.20[b] The use of external systems is identified {#ac-l2-3-1-20-b}

We do it together. Determine if the use of external systems is identified.

The organization identifies the external systems its people use for company work, such as personal accounts, third-party applications and external storage, and whether CUI is allowed on each.

Unmanned flags unrestricted consent to applications and the lack of a consent approval process, which shows where external applications can get in.

##### AC.L2-3.1.20[c] Connections to external systems are verified {#ac-l2-3-1-20-c}

We do it together. Determine if connections to external systems are verified.

The organization verifies each connection to an external system before it is used, and confirms the other party’s security and that the connection is approved.

Unmanned uses just-in-time credentials when it connects to the organization’s systems, and the connection is recorded in the audit history.

##### AC.L2-3.1.20[d] The use of external systems is verified {#ac-l2-3-1-20-d}

We do it together. Determine if the use of external systems is verified.

The organization verifies that external systems used for company work meet its requirements before they are used with CUI, and rechecks them at least once every twelve (12) months.

Unmanned does not verify external systems. It reports new applications that raise a security concern.

##### AC.L2-3.1.20[e] Connections to external systems are controlled and limited {#ac-l2-3-1-20-e}

We do it together. Determine if connections to external systems are controlled/limited.

The organization limits connections to external systems to those that are approved. Other connections are blocked or removed.

Unmanned’s public exposure scan, every 24 hours, and its asset inventory show connections and exposures that should be reviewed.

##### AC.L2-3.1.20[f] The use of external systems is controlled and limited {#ac-l2-3-1-20-f}

We do it together. Determine if the use of external systems is controlled/limited.

The organization limits the use of external systems to approved ones, and prohibits CUI on unapproved external systems.

Unmanned flags application consent settings that are too open, which the organization can tighten.

#### AC.L2-3.1.21 Portable storage use {#ac-l2-3-1-21}

Limit use of portable storage devices on external systems.

##### AC.L2-3.1.21[a] Use of portable storage containing CUI on external systems is identified and documented {#ac-l2-3-1-21-a}

Yours. Determine if the use of portable storage devices containing CUI on external systems is identified and documented.



##### AC.L2-3.1.21[b] Limits on portable storage with CUI on external systems are defined {#ac-l2-3-1-21-b}

Yours. Determine if limits on the use of portable storage devices containing CUI on external systems are defined.



##### AC.L2-3.1.21[c] The use of portable storage with CUI on external systems is limited as defined {#ac-l2-3-1-21-c}

Yours. Determine if the use of portable storage devices containing CUI on external systems is limited as defined.



#### AC.L2-3.1.22 Control public information {#ac-l2-3-1-22}

Control CUI posted or processed on publicly accessible systems.

##### AC.L2-3.1.22[a] Individuals authorized to post on public systems are identified {#ac-l2-3-1-22-a}

Yours. Determine if individuals authorized to post or process information on publicly accessible systems are identified.



##### AC.L2-3.1.22[b] Procedures to keep CUI off public systems are identified {#ac-l2-3-1-22-b}

Yours. Determine if procedures to ensure CUI is not posted or processed on publicly accessible systems are identified.



##### AC.L2-3.1.22[c] A review process exists before content is posted publicly {#ac-l2-3-1-22-c}

Yours. Determine if a review process is in place prior to posting of any content to publicly accessible systems.



##### AC.L2-3.1.22[d] Public content is reviewed to ensure it does not include CUI {#ac-l2-3-1-22-d}

We do it together. Determine if content on publicly accessible systems is reviewed to ensure that it does not include CUI.

The organization reviews content that is already public at least once every quarter to confirm it does not include CUI.

Unmanned scans public exposures every 24 hours, which helps the organization see what is reachable on the internet. The content itself is reviewed by the organization.

##### AC.L2-3.1.22[e] Mechanisms are in place to remove and address improper posting of CUI {#ac-l2-3-1-22-e}

We do it together. Determine if mechanisms are in place to remove and address improper posting of CUI.

The organization removes improperly posted CUI promptly, treats it as a security incident under the incident response plan and records what was done.

Unmanned can show what is publicly exposed so that a problem is found sooner. Removal is done by the organization.

### Awareness and training (AT) {#cmmc-awareness-training}

How an organization makes people aware of security risks and trains them for their security duties, with where Unmanned helps.

#### AT.L2-3.2.1 Role-based risk awareness {#at-l2-3-2-1}

Ensure that managers, systems administrators, and users of organizational systems are made aware of the security risks associated with their activities and of the applicable policies, standards, and procedures related to the security of those systems.

##### AT.L2-3.2.1[a] Security risks of CUI activities are identified {#at-l2-3-2-1-a}

We do it together. Determine if security risks associated with organizational activities involving CUI are identified.

The organization identifies the security risks that come with its activities involving Controlled Unclassified Information (CUI), such as creating, storing, sharing, printing and transmitting it, working with it remotely and using third-party or AI tools near it. The risks are recorded in the risk assessment described in RA.L2-3.11.1 and reviewed at least once every twelve (12) months and after significant changes.

Unmanned supports this with live data. Its alerts, policy findings and event history show which risks are actually appearing in the organization’s environment, so the list rests on observed activity and not only on assumptions.

The organization’s security lead owns the list of risks and shares the relevant parts with managers, administrators and users. The list is updated when the assessment changes.

##### AT.L2-3.2.1[b] Security policies, standards and procedures are identified {#at-l2-3-2-1-b}

We do it together. Determine if policies, standards, and procedures related to the security of the system are identified.

The organization keeps a current list of the policies, standards and procedures that relate to the security of its systems, including access control, incident response, operations security, asset management and the code of conduct. Each has an owner and a review date, and the list is reviewed at least once every twelve (12) months.

This page holds Unmanned’s own incident response plan, as a reference. In the Unmanned app, each CMMC requirement links to the policy that covers it, so a person can go from a requirement straight to the text that applies.

New staff are told where the list is kept, and changes are announced to everyone they affect.

##### AT.L2-3.2.1[c] Managers, administrators and users are made aware of security risks {#at-l2-3-2-1-c}

We do it together. Determine if managers, systems administrators, and users of the system are made aware of the security risks associated with their activities.

The organization makes managers, system administrators and users aware of the security risks that come with their activities. Awareness is provided when someone joins, before they are given access to CUI and at least once every twelve (12) months after that. Content is matched to the role: administrators learn about privileged account misuse, and managers learn about their part in approving access.

Unmanned adds reminders in the moment. A sensor can show a notice on a user’s computer, such as a security greeting with a security score or a service outage message. These reinforce training but do not replace it.

The organization records who was made aware, when and of what, for example in a training platform report or sign-in sheet, and keeps the record for at least one (1) year.

##### AT.L2-3.2.1[d] Managers, administrators and users are made aware of applicable security policies {#at-l2-3-2-1-d}

We do it together. Determine if managers, systems administrators, and users of the system are made aware of the applicable policies, standards, and procedures related to the security of the system.

The organization makes the same groups aware of the policies, standards and procedures that apply to them. Every person acknowledges the security policies, in writing or electronically, when they join and every twelve (12) months after that. Material changes are communicated to the people they affect when they take effect.

Unmanned does not distribute or track policy acknowledgments. It helps by pointing from each CMMC requirement to the policy that covers it, and by flagging the setup gaps that a policy forbids, such as accounts without multifactor authentication.

The security lead keeps the acknowledgment records and follows up with anyone who has not completed them.

#### AT.L2-3.2.2 Role-based training {#at-l2-3-2-2}

Ensure that personnel are trained to carry out their assigned information security-related duties and responsibilities.

##### AT.L2-3.2.2[a] Security duties, roles and responsibilities are defined {#at-l2-3-2-2-a}

We do it together. Determine if information security-related duties, roles, and responsibilities are defined.

The organization defines the duties, roles and responsibilities that relate to information security, including the security lead, system administrators, incident responders, data owners and general users. The definitions are written down, state what each role may and must do and are reviewed at least once every twelve (12) months.

Unmanned makes ownership visible: every CMMC requirement in the Unmanned app has an owner, so each responsibility traces to a named person. Unmanned’s audit history records what Unmanned does on the organization’s behalf.

The security lead approves the role definitions and keeps them with the access management procedure.

##### AT.L2-3.2.2[b] Security duties are assigned to designated personnel {#at-l2-3-2-2-b}

We do it together. Determine if information security-related duties, roles, and responsibilities are assigned to designated personnel.

The organization assigns each security duty to a named person or role and records the assignment. When someone changes jobs or leaves, their security duties are reassigned before the change takes effect.

In the Unmanned app, the owner on each requirement records who is responsible for it. Changing the owner changes the assignment, and requirements without an owner show as open.

Managers confirm the assignments with the security lead at least once every twelve (12) months.

##### AT.L2-3.2.2[c] Personnel are trained for their security duties {#at-l2-3-2-2-c}

Yours. Determine if personnel are adequately trained to carry out their assigned information security-related duties, roles, and responsibilities.



#### AT.L2-3.2.3 Insider threat awareness {#at-l2-3-2-3}

Provide security awareness training on recognizing and reporting potential indicators of insider threat.

##### AT.L2-3.2.3[a] Insider threat indicators are identified {#at-l2-3-2-3-a}

We do it together. Determine if potential indicators associated with insider threats are identified.

The organization defines the potential indicators of insider threat that its people should recognize. They include access to files or systems outside a person’s role, large or unexpected downloads or transfers, sign-ins at unusual times or places, attempts to bypass or disable security controls and unauthorized software or devices.

Unmanned reviews the organization’s recent activity every 15 minutes for clear signs of a security breach, and flags account setups that raise insider risk, such as too many administrators, accounts that are no longer used and users excluded from multifactor authentication.

The security lead reviews the list of indicators at least once every twelve (12) months and after any insider incident.

##### AT.L2-3.2.3[b] Insider threat awareness training is provided {#at-l2-3-2-3-b}

Yours. Determine if security awareness training on recognizing and reporting potential indicators of insider threat is provided to managers and employees.



### Audit and accountability (AU) {#cmmc-audit-and-accountability}

How an organization creates, protects and reviews audit records so actions can be traced, with how Unmanned supports each step.

#### AU.L2-3.3.1 System auditing {#au-l2-3-3-1}

Create and retain system audit logs and records to the extent needed to enable the monitoring, analysis, investigation, and reporting of unlawful or unauthorized system activity.

##### AU.L2-3.3.1[a] The event types to be logged are specified {#au-l2-3-3-1-a}

We do it together. Determine if audit logs needed (i.e., event types to be logged) to enable the monitoring, analysis, investigation, and reporting of unlawful or unauthorized system activity are specified.

The organization specifies the events its systems must log so that unlawful or unauthorized activity can be monitored, analyzed, investigated and reported. At minimum these are sign-ins and sign-outs, failed sign-ins, account and permission changes, administrator actions, changes to security settings, access to CUI, software installs and system faults.

Unmanned collects security alerts from connected services every 5 minutes and event logs every 10 minutes. Sensors send endpoint events every 5 minutes, including software installs, new services, scheduled tasks and changes to administrator groups. These cover many of the events the organization specified, depending on what each source provides.

##### AU.L2-3.3.1[b] The content of audit records is defined {#au-l2-3-3-1-b}

We do it together. Determine if the content of audit records needed to support monitoring, analysis, investigation, and reporting of unlawful or unauthorized system activity is defined.

The organization defines what each audit record must contain: what happened, when, where, which source, which user or process and what the outcome was.

Unmanned records its own activity in an audit history with a time, the source and a description for each entry, and each signal it raises carries the asset, severity, status and dates.

##### AU.L2-3.3.1[c] Audit records are created {#au-l2-3-3-1-c}

We do it. Determine if audit records are created (generated).

The organization configures its systems and services to generate audit records for the specified events, and checks that logging stays on.

Unmanned writes an audit entry for each signal it receives and each action it takes, and it collects the audit and event logs that connected services produce.

##### AU.L2-3.3.1[d] Audit records contain the defined content {#au-l2-3-3-1-d}

We do it. Determine if audit records, once created, contain the defined content.

The organization checks a sample of its audit records at least once every twelve (12) months to confirm they contain the defined content.

Entries in the Unmanned audit history carry a UTC timestamp, the source and the details of what occurred, so each can be traced.

##### AU.L2-3.3.1[e] Retention requirements for audit records are defined {#au-l2-3-3-1-e}

We do it together. Determine if retention requirements for audit records are defined.

The organization defines how long audit records are kept: at least ninety (90) days online, and longer where its contracts or the type of data require.

Unmanned keeps its audit history for 90 days by default. The organization can ask for a different period.

##### AU.L2-3.3.1[f] Audit records are retained as defined {#au-l2-3-3-1-f}

We do it. Determine if audit records are retained as defined.

The organization keeps audit records for the defined period and checks at least once every quarter that older records are still available.

Unmanned holds audit history for the defined period, 90 days by default, and the organization can ask for a longer or shorter period. Searches cover the period that is kept.

#### AU.L2-3.3.2 User accountability {#au-l2-3-3-2}

Ensure that the actions of individual system users can be uniquely traced to those users so they can be held accountable for their actions.

##### AU.L2-3.3.2[a] The content needed to trace users to their actions is defined {#au-l2-3-3-2-a}

We do it together. Determine if the content of the audit records needed to support the ability to uniquely trace users to their actions is defined.

The organization requires audit records to identify the person or process that acted, so that every action can be traced to one individual. Shared accounts are not allowed.

Unmanned collects the user identity where a connected service records one with an event, and records the account or asset on each signal it raises.

##### AU.L2-3.3.2[b] Audit records contain the content needed to trace users {#au-l2-3-3-2-b}

We do it together. Determine if audit records, once created, contain the defined content.

The organization confirms that its audit records name the user, the time and the action, and fixes any system that does not.

Unmanned can search its history by user, asset or text and by date, which lets the organization follow one person’s actions across sources.

#### AU.L2-3.3.3 Event review {#au-l2-3-3-3}

Review and update logged events.

##### AU.L2-3.3.3[a] A process for when to review logged events is defined {#au-l2-3-3-3-a}

We do it together. Determine if a process for determining when to review logged events is defined.

The organization defines when logged events are reviewed: alerts as they occur, routine reviews at least once every week and a full review of what is logged at least once every twelve (12) months.

Unmanned’s security operations center reviews signals around the clock, and an automated review of the last 15 minutes of activity looks for clear signs of a breach every 15 minutes.

##### AU.L2-3.3.3[b] Logged event types are reviewed under the defined process {#au-l2-3-3-3-b}

We do it together. Determine if event types being logged are reviewed in accordance with the defined review process.

The organization follows the review process and keeps a record of each review and what came of it.

Unmanned keeps each signal’s steps and outcome, so a review leaves a record. The monthly report summarizes what was found and how it was resolved.

##### AU.L2-3.3.3[c] Logged event types are updated based on the review {#au-l2-3-3-3-c}

We do it together. Determine if event types being logged are updated based on the review.

The organization updates what it logs when a review shows a gap, for example after an incident or a new system, and records the change.

Unmanned adds alert and event sources over time, and the organization connects new sources in the Unmanned app when it adds new systems.

#### AU.L2-3.3.4 Audit failure alerting {#au-l2-3-3-4}

Alert in the event of an audit logging process failure.

##### AU.L2-3.3.4[a] People or roles to alert on audit logging failure are identified {#au-l2-3-3-4-a}

We do it together. Determine if personnel or roles to be alerted in the event of an audit logging process failure are identified.

The organization names the people or roles who are alerted when audit logging fails, such as the security lead and the system administrator.

In the Unmanned app, the owner of a requirement and the people who receive notifications for the organization are set by the organization.

##### AU.L2-3.3.4[b] The types of audit logging failure that cause an alert are defined {#au-l2-3-3-4-b}

We do it together. Determine if types of audit logging process failures for which alert will be generated are defined.

The organization defines the failures that raise an alert: logging stopped, a log source unreachable, storage full, records dropped or an unexpected change to logging settings.

When Unmanned cannot collect from a connected source, for example because credentials expire, it records the error in its audit history.

##### AU.L2-3.3.4[c] Identified people or roles are alerted when logging fails {#au-l2-3-3-4-c}

We do it together. Determine if identified personnel or roles are alerted in the event of an audit logging process failure.

The organization sends the alert to the named people or roles, and expects a response within one (1) business day.

Unmanned’s notices go to the channels the organization has connected, and the security operations center is aware of the signals Unmanned raises.

#### AU.L2-3.3.5 Audit correlation {#au-l2-3-3-5}

Correlate audit record review, analysis, and reporting processes for investigation and response to indications of unlawful, unauthorized, suspicious, or unusual activity.

##### AU.L2-3.3.5[a] Review, analysis and reporting processes are defined {#au-l2-3-3-5-a}

We do it. Determine if audit record review, analysis, and reporting processes for investigation and response to indications of unlawful, unauthorized, suspicious, or unusual activity are defined.

The organization defines how audit records are reviewed, analyzed and reported to find and respond to unlawful, unauthorized, suspicious or unusual activity, who does the work and how it is escalated.

Unmanned’s process is that signals are triaged immediately by people and AI, investigated where warranted, and given a due time of 1 hour for critical and 24 hours for high and medium.

##### AU.L2-3.3.5[b] The defined review, analysis and reporting processes are correlated {#au-l2-3-3-5-b}

We do it. Determine if defined audit record review, analysis, and reporting processes are correlated.

The organization correlates audit records from different systems so that one event can be followed across them, and ties the results to incident handling.

Unmanned brings events and alerts from many sources into one list of signals, each tied to the account or asset it concerns, reviews the last 15 minutes of activity across them every 15 minutes, and recognizes duplicate signals.

#### AU.L2-3.3.6 Reduction and reporting {#au-l2-3-3-6}

Provide audit record reduction and report generation to support on-demand analysis and reporting.

##### AU.L2-3.3.6[a] An audit record reduction capability supports on-demand analysis {#au-l2-3-3-6-a}

We do it. Determine if an audit record reduction capability that supports on-demand analysis is provided.

The organization provides a way to filter and summarize large volumes of audit records on demand, so an investigator can find what matters.

The Unmanned audit history can be searched by text and by a date range.

##### AU.L2-3.3.6[b] A report generation capability supports on-demand reporting {#au-l2-3-3-6-b}

We do it. Determine if a report generation capability that supports on-demand reporting is provided.

The organization can produce reports from audit records on demand, for an investigation, a review or a request from a customer or authority.

Unmanned sends a monthly security report and keeps a daily assessment of its testing activity in the organization’s account, and the audit search can be used for specific questions.

#### AU.L2-3.3.7 Authoritative time source {#au-l2-3-3-7}

Provide a system capability that compares and synchronizes internal system clocks with an authoritative source to generate time stamps for audit records.

##### AU.L2-3.3.7[a] Internal system clocks are used to generate timestamps {#au-l2-3-3-7-a}

We do it together. Determine if internal system clocks are used to generate time stamps for audit records.

The organization generates audit record timestamps from the system clock of each device and service, in a consistent format.

Unmanned records its own audit entries and actions with UTC timestamps.

##### AU.L2-3.3.7[b] An authoritative time source is specified {#au-l2-3-3-7-b}

We do it together. Determine if an authoritative source with which to compare and synchronize internal system clocks is specified.

The organization specifies the authoritative time source, such as a public or provider time service, that its systems synchronize with.

Unmanned runs on Amazon Web Services. The organization names its own time source for its own systems.

##### AU.L2-3.3.7[c] Clocks used for timestamps are synchronized with the specified source {#au-l2-3-3-7-c}

We do it together. Determine if internal system clocks used to generate time stamps for audit records are compared to and synchronized with the specified authoritative time source.

The organization configures every system to synchronize its clock with the specified source, and checks at least once every quarter that the clocks agree.

Sensors report endpoint events with times, and Unmanned records its own entries in UTC, which makes events from different sources easier to line up.

#### AU.L2-3.3.8 Audit protection {#au-l2-3-3-8}

Protect audit information and audit logging tools from unauthorized access, modification, and deletion.

##### AU.L2-3.3.8[a] Audit information is protected from unauthorized access {#au-l2-3-3-8-a}

We do it together. Determine if audit information is protected from unauthorized access.

The organization limits access to audit information to the people who need it for monitoring, investigation and audit, and gives them read-only access wherever possible.

Files that Unmanned stores are encrypted and reachable only by admins on the organization’s account through the Unmanned app. The Unmanned audit history can be searched and read by users of the account.

##### AU.L2-3.3.8[b] Audit information is protected from unauthorized modification {#au-l2-3-3-8-b}

We do it. Determine if audit information is protected from unauthorized modification.

The organization protects audit information from change. Records are written once, stored away from the systems that produced them and checked for tampering.

The Unmanned app offers search of the audit history and no way to edit an entry.

##### AU.L2-3.3.8[c] Audit information is protected from unauthorized deletion {#au-l2-3-3-8-c}

We do it. Determine if audit information is protected from unauthorized deletion.

The organization stops audit records from being deleted before the end of their retention period, except by an approved process.

Unmanned keeps audit history for its retention period of 90 days by default, and the app offers no way to delete entries.

##### AU.L2-3.3.8[d] Audit logging tools are protected from unauthorized access {#au-l2-3-3-8-d}

We do it together. Determine if audit logging tools are protected from unauthorized access.

The organization limits access to its logging tools and settings to the administrators who manage them.

Connections to the organization’s services are set up by the organization’s administrators, who grant Unmanned the credentials it uses.

##### AU.L2-3.3.8[e] Audit logging tools are protected from unauthorized modification {#au-l2-3-3-8-e}

We do it together. Determine if audit logging tools are protected from unauthorized modification.

The organization controls changes to logging tools through its change process, and alerts when logging settings are changed.

Unmanned collects the events that connected services record, which include changes to security settings where the service records them.

##### AU.L2-3.3.8[f] Audit logging tools are protected from unauthorized deletion {#au-l2-3-3-8-f}

We do it together. Determine if audit logging tools are protected from unauthorized deletion.

The organization prevents logging tools and their configuration from being removed without approval.

Unmanned records the loss of a connection to a source in its audit history.

#### AU.L2-3.3.9 Audit management {#au-l2-3-3-9}

Limit management of audit logging functionality to a subset of privileged users.

##### AU.L2-3.3.9[a] A subset of privileged users who manage audit logging is defined {#au-l2-3-3-9-a}

We do it together. Determine if a subset of privileged users granted access to manage audit logging functionality is defined.

The organization defines the small group of privileged users who may manage audit logging, and records who they are.

In the Unmanned app, admins on the organization’s account are the people who connect and disconnect sources, and the organization decides who those admins are.

##### AU.L2-3.3.9[b] Management of audit logging is limited to the defined subset {#au-l2-3-3-9-b}

We do it together. Determine if management of audit logging functionality is limited to the defined subset of privileged users.

The organization limits the management of logging to the defined group and reviews the group at least once every quarter.

Unmanned flags administrator accounts that are broader than expected so the organization can keep the group small.

### Configuration management (CM) {#cmmc-configuration-management}

How an organization sets baselines, controls changes and keeps systems limited to what they need, with how Unmanned supports each step.

#### CM.L2-3.4.1 System baselining {#cm-l2-3-4-1}

Establish and maintain baseline configurations and inventories of organizational systems (including hardware, software, firmware, and documentation) throughout the respective system development life cycles.

##### CM.L2-3.4.1[a] A baseline configuration is established {#cm-l2-3-4-1-a}

We do it together. Determine if a baseline configuration is established.

The organization establishes a baseline configuration for each type of system it uses: the approved operating system and version, settings, services and software. New systems are built from the baseline.

Unmanned enforces a security baseline on computers that run a sensor once a month. It removes third-party antivirus and turns on the operating system’s own protection: Microsoft Defender on Windows, and the firewall, Gatekeeper and XProtect on Macs. It keeps the result in its audit history.

##### CM.L2-3.4.1[b] The baseline configuration includes hardware, software, firmware and documentation {#cm-l2-3-4-1-b}

We do it together. Determine if the baseline configuration includes hardware, software, firmware, and documentation.

The baseline covers the hardware, software and firmware of each system and the documents that describe it, such as diagrams and settings.

Unmanned’s hourly inventory lists the devices and identities its connected services report, and sensor events record software installs. The organization adds firmware and documentation to its baseline records.

##### CM.L2-3.4.1[c] The baseline configuration is maintained throughout the system life cycle {#cm-l2-3-4-1-c}

We do it together. Determine if the baseline configuration is maintained (reviewed and updated) throughout the system development life cycle.

The organization reviews and updates each baseline at least once every twelve (12) months, after significant changes and when systems are retired.

Unmanned’s monthly enforcement and weekly updates on sensors keep computers close to their baseline, and the results are in the audit history.

##### CM.L2-3.4.1[d] A system inventory is established {#cm-l2-3-4-1-d}

We do it together. Determine if a system inventory is established.

The organization keeps an inventory of its systems: hardware, software, firmware and the documentation that goes with them, with an owner for each.

Unmanned builds an inventory of identities, domains and devices from the connected services and sensors. Items Unmanned cannot see, such as network equipment and printers, are added by the organization.

##### CM.L2-3.4.1[e] The system inventory includes hardware, software, firmware and documentation {#cm-l2-3-4-1-e}

We do it together. Determine if the system inventory includes hardware, software, firmware, and documentation.

The inventory records hardware, installed software, firmware versions and where the documentation is kept for each system.

Unmanned’s inventory covers devices and identities. Sensors report new software installs as events but do not keep a list of what is installed. The organization records software versions, firmware and documentation.

##### CM.L2-3.4.1[f] The system inventory is maintained throughout the system life cycle {#cm-l2-3-4-1-f}

We do it together. Determine if the inventory is maintained (reviewed and updated) throughout the system development life cycle.

The organization updates the inventory when systems are added, changed or retired and checks it at least once every quarter.

Unmanned refreshes its inventory every hour, and new applications, systems and changes appear in it and are flagged whenever they raise a security concern. An asset that Unmanned stops seeing drops out of the inventory after 30 days.

#### CM.L2-3.4.2 Security configuration enforcement {#cm-l2-3-4-2}

Establish and enforce security configuration settings for information technology products employed in organizational systems.

##### CM.L2-3.4.2[a] Security configuration settings are established and included in the baseline {#cm-l2-3-4-2-a}

We do it together. Determine if security configuration settings for information technology products employed in the system are established and included in the baseline configuration.

The organization defines the security settings for each product it uses, such as password rules, encryption, firewall state and logging, and includes them in the baseline. Where it can, it follows a recognized benchmark.

The security settings Unmanned applies through sensors are the operating system’s built-in protection (Microsoft Defender on Windows; the firewall, Gatekeeper and XProtect on Macs) and removal of conflicting antivirus. Unmanned also flags settings in cloud identity services that weaken security, such as missing multifactor authentication.

##### CM.L2-3.4.2[b] Security configuration settings are enforced {#cm-l2-3-4-2-b}

We do it together. Determine if security configuration settings for information technology products employed in the system are enforced.

The organization enforces the settings with management tools and checks for drift. Settings that drift are corrected.

Unmanned enforces the endpoint baseline once a month through sensors and checks every hour for suspicious browser notification permissions. For cloud services Unmanned flags settings that have drifted as recommendations for the organization to review.

#### CM.L2-3.4.3 System change management {#cm-l2-3-4-3}

Track, review, approve or disapprove, and log changes to organizational systems.

##### CM.L2-3.4.3[a] Changes to the system are tracked {#cm-l2-3-4-3-a}

We do it together. Determine if changes to the system are tracked.

The organization tracks every change to its systems in a ticket, change record or the version history of code and configuration.

Unmanned records its own maintenance in its audit history, and sensors report software installs, new services, scheduled tasks and changes to administrator groups.

##### CM.L2-3.4.3[b] Changes to the system are reviewed {#cm-l2-3-4-3-b}

We do it together. Determine if changes to the system are reviewed.

The organization reviews each change before it is made, looking at what it affects and whether it is needed. Someone other than the requester reviews it.

Unmanned does not review the organization’s changes. A person in the Unmanned security operations center signs off on the scripts Unmanned runs through sensors.

##### CM.L2-3.4.3[c] Changes to the system are approved or disapproved {#cm-l2-3-4-3-c}

Yours. Determine if changes to the system are approved or disapproved.



##### CM.L2-3.4.3[d] Changes to the system are logged {#cm-l2-3-4-3-d}

We do it together. Determine if changes to the system are logged.

The organization keeps a log of changes, showing what changed, who changed it and when.

Unmanned collects audit events from connected services every 10 minutes and endpoint events from sensors every 5 minutes, which include changes where the source records them.

#### CM.L2-3.4.4 Security impact analysis {#cm-l2-3-4-4}

Analyze the security impact of changes prior to implementation.

##### CM.L2-3.4.4[a] The security impact of changes is analyzed before implementation {#cm-l2-3-4-4-a}

We do it together. Determine if the security impact of changes to the system is analyzed prior to implementation.

The organization analyzes the security impact of a change before it is made, looking at what it could expose, what it depends on and how to undo it.

Unmanned does not analyze the organization’s changes. After a change, Unmanned’s checks and scans can show whether it opened a new weakness.

#### CM.L2-3.4.5 Access restrictions for change {#cm-l2-3-4-5}

Define, document, approve, and enforce physical and logical access restrictions associated with changes to organizational systems.

##### CM.L2-3.4.5[a] Physical access restrictions for changes are defined {#cm-l2-3-4-5-a}

Yours. Determine if physical access restrictions associated with changes to the system are defined.



##### CM.L2-3.4.5[b] Physical access restrictions for changes are documented {#cm-l2-3-4-5-b}

Yours. Determine if physical access restrictions associated with changes to the system are documented.



##### CM.L2-3.4.5[c] Physical access restrictions for changes are approved {#cm-l2-3-4-5-c}

Yours. Determine if physical access restrictions associated with changes to the system are approved.



##### CM.L2-3.4.5[d] Physical access restrictions for changes are enforced {#cm-l2-3-4-5-d}

Yours. Determine if physical access restrictions associated with changes to the system are enforced.



##### CM.L2-3.4.5[e] Logical access restrictions for changes are defined {#cm-l2-3-4-5-e}

We do it together. Determine if logical access restrictions associated with changes to the system are defined.

The organization defines who may make changes to each system through its administrative interfaces and tools, and limits that to authorized administrators.

Unmanned flags accounts with administrator rights that look broader than expected.

##### CM.L2-3.4.5[f] Logical access restrictions for changes are documented {#cm-l2-3-4-5-f}

We do it together. Determine if logical access restrictions associated with changes to the system are documented.

The organization writes down the logical access restrictions for changes, including the roles that can make them.

Unmanned records who owns each requirement in its compliance view.

##### CM.L2-3.4.5[g] Logical access restrictions for changes are approved {#cm-l2-3-4-5-g}

Yours. Determine if logical access restrictions associated with changes to the system are approved.



##### CM.L2-3.4.5[h] Logical access restrictions for changes are enforced {#cm-l2-3-4-5-h}

We do it together. Determine if logical access restrictions associated with changes to the system are enforced.

The organization enforces the restrictions with role-based access and multifactor authentication for administrative access.

Unmanned flags missing multifactor authentication and passwordless administrator rights as recommendations, and collects the events that show administrator activity.

#### CM.L2-3.4.6 Least functionality {#cm-l2-3-4-6}

Employ the principle of least functionality by configuring organizational systems to provide only essential capabilities.

##### CM.L2-3.4.6[a] Essential system capabilities are defined {#cm-l2-3-4-6-a}

Yours. Determine if essential system capabilities are defined based on the principle of least functionality.



##### CM.L2-3.4.6[b] The system is configured to provide only the essential capabilities {#cm-l2-3-4-6-b}

We do it together. Determine if the system is configured to provide only the defined essential capabilities.

The organization configures each system to provide only its essential capabilities, and removes or turns off the rest.

Unmanned’s endpoint baseline turns on protections and removes conflicting security software, and its public exposure scan every 24 hours shows services that are reachable from the internet.

#### CM.L2-3.4.7 Nonessential functionality {#cm-l2-3-4-7}

Restrict, disable, or prevent the use of nonessential programs, functions, ports, protocols, and services.

##### CM.L2-3.4.7[a] Essential programs are defined {#cm-l2-3-4-7-a}

Yours. Determine if essential programs are defined.



##### CM.L2-3.4.7[b] The use of nonessential programs is defined {#cm-l2-3-4-7-b}

Yours. Determine if the use of nonessential programs is defined.



##### CM.L2-3.4.7[c] Nonessential programs are restricted, disabled or prevented as defined {#cm-l2-3-4-7-c}

We do it together. Determine if the use of nonessential programs is restricted, disabled, or prevented as defined.

The organization removes or disables nonessential programs on its systems.

Sensor events record software that is installed, so a program that was added without approval can be noticed.

##### CM.L2-3.4.7[d] Essential functions are defined {#cm-l2-3-4-7-d}

Yours. Determine if essential functions are defined.



##### CM.L2-3.4.7[e] The use of nonessential functions is defined {#cm-l2-3-4-7-e}

Yours. Determine if the use of nonessential functions is defined.



##### CM.L2-3.4.7[f] Nonessential functions are restricted, disabled or prevented as defined {#cm-l2-3-4-7-f}

Yours. Determine if the use of nonessential functions is restricted, disabled, or prevented as defined.



##### CM.L2-3.4.7[g] Essential ports are defined {#cm-l2-3-4-7-g}

Yours. Determine if essential ports are defined.



##### CM.L2-3.4.7[h] The use of nonessential ports is defined {#cm-l2-3-4-7-h}

Yours. Determine if the use of nonessential ports is defined.



##### CM.L2-3.4.7[i] Nonessential ports are restricted, disabled or prevented as defined {#cm-l2-3-4-7-i}

We do it together. Determine if the use of nonessential ports is restricted, disabled, or prevented as defined.

The organization closes ports that are not needed and blocks them with firewall rules.

Unmanned’s public exposure scan every 24 hours checks the domains it learns about from connected services and raises signals for open services that carry risk. Unmanned also turns on the firewall on Macs that run a sensor.

##### CM.L2-3.4.7[j] Essential protocols are defined {#cm-l2-3-4-7-j}

Yours. Determine if essential protocols are defined.



##### CM.L2-3.4.7[k] The use of nonessential protocols is defined {#cm-l2-3-4-7-k}

Yours. Determine if the use of nonessential protocols is defined.



##### CM.L2-3.4.7[l] Nonessential protocols are restricted, disabled or prevented as defined {#cm-l2-3-4-7-l}

We do it together. Determine if the use of nonessential protocols is restricted, disabled, or prevented as defined.

The organization disables insecure and unneeded protocols and keeps a record of exceptions.

Unmanned flags legacy sign-in methods that are not blocked in connected identity services.

##### CM.L2-3.4.7[m] Essential services are defined {#cm-l2-3-4-7-m}

Yours. Determine if essential services are defined.



##### CM.L2-3.4.7[n] The use of nonessential services is defined {#cm-l2-3-4-7-n}

Yours. Determine if the use of nonessential services is defined.



##### CM.L2-3.4.7[o] Nonessential services are restricted, disabled or prevented as defined {#cm-l2-3-4-7-o}

We do it together. Determine if the use of nonessential services is restricted, disabled, or prevented as defined.

The organization disables services that are not needed and checks this at least once every twelve (12) months.

Unmanned’s public exposure scan can show services that are reachable from the internet and should be turned off.

#### CM.L2-3.4.8 Application execution policy {#cm-l2-3-4-8}

Apply deny-by-exception (blacklisting) policy to prevent the use of unauthorized software or deny-all, permit-by-exception (whitelisting) policy to allow the execution of authorized software.

##### CM.L2-3.4.8[a] A policy specifies whether allowlisting or blocklisting is used {#cm-l2-3-4-8-a}

Yours. Determine if a policy specifying whether whitelisting or blacklisting is to be implemented is specified.



##### CM.L2-3.4.8[b] The software allowed or denied is specified {#cm-l2-3-4-8-b}

Yours. Determine if the software allowed to execute under whitelisting or denied use under blacklisting is specified.



##### CM.L2-3.4.8[c] Allowlisting or blocklisting is implemented as specified {#cm-l2-3-4-8-c}

We do it together. Determine if whitelisting to allow the execution of authorized software or blacklisting to prevent the use of unauthorized software is implemented as specified.

The organization implements the policy with application control tools on its systems.

Unmanned records software installs and runs a threat scan on computers weekly, and a person reviews findings. Blocking software is done in the organization’s own tools.

#### CM.L2-3.4.9 User-installed software {#cm-l2-3-4-9}

Control and monitor user-installed software.

##### CM.L2-3.4.9[a] A policy for controlling software installed by users is established {#cm-l2-3-4-9-a}

Yours. Determine if a policy for controlling the installation of software by users is established.



##### CM.L2-3.4.9[b] Installation of software by users is controlled based on the policy {#cm-l2-3-4-9-b}

We do it together. Determine if installation of software by users is controlled based on the established policy.

The organization enforces the installation policy with standard accounts and application control, so that software cannot be installed without approval.

Unmanned flags accounts with passwordless administrator rights, which make it easy to install software without approval.

##### CM.L2-3.4.9[c] Installation of software by users is monitored {#cm-l2-3-4-9-c}

We do it together. Determine if installation of software by users is monitored.

The organization monitors software that users install and reviews the reports.

Sensors collect endpoint events every 5 minutes, including software installs, and Unmanned raises a signal when something looks wrong.

### Identification and authentication (IA) {#cmmc-identification-and-authentication}

How an organization identifies and verifies users, processes and devices, and manages passwords, with where Unmanned helps.

#### IA.L2-3.5.1 Identification {#ia-l2-3-5-1}

Identify system users, processes acting on behalf of users, and devices.

##### IA.L2-3.5.1[a] System users are identified {#ia-l2-3-5-1-a}

We do it together. Determine if system users are identified.

The organization gives every user a unique identifier, such as an account name tied to one named person, and does not allow shared or anonymous accounts for access to systems that hold CUI.

Unmanned lists the user accounts in Google, Microsoft and JumpCloud every hour, so the organization can compare them with the people it has authorized and spot accounts nobody expected.

##### IA.L2-3.5.1[b] Processes acting on behalf of users are identified {#ia-l2-3-5-1-b}

We do it together. Determine if processes acting on behalf of users are identified.

The organization gives each process that acts for users, such as a service account, an integration or an automation, its own identifier with a named owner and a purpose.

Unmanned’s list of identities covers the user accounts that Google, Microsoft and JumpCloud report. It flags privileged directory binding accounts in JumpCloud, which are used by systems and not by people.

##### IA.L2-3.5.1[c] Devices accessing the system are identified {#ia-l2-3-5-1-c}

We do it together. Determine if devices accessing the system are identified.

The organization gives each device that connects to its systems an identifier and keeps an inventory, so that every connection can be tied to a known device.

Unmanned lists the devices that its connected services and sensors report every hour. Each sensor reports under its own token, which identifies the device to Unmanned.

#### IA.L2-3.5.2 Authentication {#ia-l2-3-5-2}

Authenticate (or verify) the identities of users, processes, or devices, as a prerequisite to allowing access to organizational systems.

##### IA.L2-3.5.2[a] The identity of each user is authenticated before access {#ia-l2-3-5-2-a}

We do it together. Determine if the identity of each user is authenticated or verified as a prerequisite to system access.

The organization verifies the identity of every user before allowing access to its systems. A user proves who they are with at least a password and, for the systems described in its access policy, a second factor.

Sign-in to the Unmanned app is handled by a managed sign-in service, and the organization’s identity services are monitored by Unmanned for audit events and weak settings, and for sign-in events where a source provides them.

##### IA.L2-3.5.2[b] The identity of each process acting for a user is authenticated {#ia-l2-3-5-2-b}

We do it together. Determine if the identity of each process acting on behalf of a user is authenticated or verified as a prerequisite to system access.

The organization requires every process that acts for a user to authenticate with its own credential, such as a key, certificate or token, before it gets access.

Unmanned connects to the organization’s services with credentials that the organization grants for a defined purpose, and it uses just-in-time credentials whenever it pulls data.

##### IA.L2-3.5.2[c] The identity of each device is authenticated before it connects {#ia-l2-3-5-2-c}

We do it together. Determine if the identity of each device accessing or connecting to the system is authenticated or verified as a prerequisite to system access.

The organization authenticates each device before it connects, for example with a certificate, an enrolled-device check or a device token.

Each sensor identifies itself to Unmanned with its own token, so Unmanned can tell which device is reporting and which device an action is for.

#### IA.L2-3.5.3 Multifactor authentication {#ia-l2-3-5-3}

Use multifactor authentication for local and network access to privileged accounts and for network access to non-privileged accounts.

##### IA.L2-3.5.3[a] Privileged accounts are identified {#ia-l2-3-5-3-a}

We do it together. Determine if privileged accounts are identified.

The organization identifies its privileged accounts so that stronger authentication can be applied to them.

Unmanned finds privileged accounts in Microsoft, Google and JumpCloud every hour and flags too many global or super administrators.

##### IA.L2-3.5.3[b] Multifactor authentication is implemented for local access to privileged accounts {#ia-l2-3-5-3-b}

We do it together. Determine if multifactor authentication is implemented for local access to privileged accounts.

The organization requires multifactor authentication for privileged accounts that sign in at a device, such as an administrator signing in at a server console.

Unmanned flags missing multifactor authentication as a recommendation for the organization to review. The organization turns it on in its own systems.

##### IA.L2-3.5.3[c] Multifactor authentication is implemented for network access to privileged accounts {#ia-l2-3-5-3-c}

We do it together. Determine if multifactor authentication is implemented for network access to privileged accounts.

The organization requires multifactor authentication whenever a privileged account signs in over a network, including remote and cloud administration.

Unmanned flags tenants where multifactor authentication is not enforced for everyone (Microsoft and Google) and users excluded from it (JumpCloud).

##### IA.L2-3.5.3[d] Multifactor authentication is implemented for network access to non-privileged accounts {#ia-l2-3-5-3-d}

We do it together. Determine if multifactor authentication is implemented for network access to non-privileged accounts.

The organization requires multifactor authentication for every user who signs in over a network, not only for administrators.

Unmanned flags tenants where multifactor authentication is not enforced for all users in Microsoft, Google and JumpCloud. Sign-in to the Unmanned app also uses multifactor authentication.

#### IA.L2-3.5.4 Replay-resistant authentication {#ia-l2-3-5-4}

Employ replay-resistant authentication mechanisms for network access to privileged and non-privileged accounts.

##### IA.L2-3.5.4[a] Replay-resistant authentication is implemented for network access {#ia-l2-3-5-4-a}

We do it together. Determine if replay-resistant authentication mechanisms are implemented for network account access to privileged and non-privileged accounts.

The organization uses authentication that cannot be replayed by an attacker who has captured it, such as modern token-based sign-in, time-based one-time codes or hardware security keys, for network access by every account.

In Microsoft, Unmanned flags tenants that do not block legacy authentication, which is more open to replay. The organization enforces replay-resistant methods in its own identity services.

#### IA.L2-3.5.5 Identifier reuse {#ia-l2-3-5-5}

Prevent reuse of identifiers for a defined period.

##### IA.L2-3.5.5[a] A period in which identifiers cannot be reused is defined {#ia-l2-3-5-5-a}

Yours. Determine if a period within which identifiers cannot be reused is defined.



##### IA.L2-3.5.5[b] Reuse of identifiers is prevented within the defined period {#ia-l2-3-5-5-b}

Yours. Determine if reuse of identifiers is prevented within the defined period.



#### IA.L2-3.5.6 Identifier handling {#ia-l2-3-5-6}

Disable identifiers after a defined period of inactivity.

##### IA.L2-3.5.6[a] A period of inactivity after which an identifier is disabled is defined {#ia-l2-3-5-6-a}

We do it together. Determine if a period of inactivity after which an identifier is disabled is defined.

The organization defines the period of inactivity after which an identifier is disabled. The period is ninety (90) days for user accounts, and shorter for accounts with privileged access.

Unmanned treats a Google or Microsoft account as stale after 90 days without a sign-in, and a Microsoft account as inactive if it has never signed in and is more than 90 days old, and flags both.

##### IA.L2-3.5.6[b] Identifiers are disabled after the defined period of inactivity {#ia-l2-3-5-6-b}

We do it together. Determine if identifiers are disabled after the defined period of inactivity.

The organization disables identifiers that have been inactive for the defined period, and records when this was done.

Unmanned flags stale and inactive accounts in Google and Microsoft every hour, and the organization acts on the recommendation.

#### IA.L2-3.5.7 Password complexity {#ia-l2-3-5-7}

Enforce a minimum password complexity and change of characters when new passwords are created.

##### IA.L2-3.5.7[a] Password complexity requirements are defined {#ia-l2-3-5-7-a}

Yours. Determine if password complexity requirements are defined.



##### IA.L2-3.5.7[b] Password change of character requirements are defined {#ia-l2-3-5-7-b}

Yours. Determine if password change of character requirements are defined.



##### IA.L2-3.5.7[c] Minimum password complexity is enforced when new passwords are created {#ia-l2-3-5-7-c}

We do it together. Determine if minimum password complexity requirements as defined are enforced when new passwords are created.

The organization enforces the minimum rules in its identity services and systems wherever it can, so that a weak password cannot be set.

In JumpCloud, Unmanned flags accounts that are exempt from password expiration.

##### IA.L2-3.5.7[d] Minimum password change of character requirements are enforced {#ia-l2-3-5-7-d}

Yours. Determine if minimum password change of character requirements as defined are enforced when new passwords are created.



#### IA.L2-3.5.8 Password reuse {#ia-l2-3-5-8}

Prohibit password reuse for a specified number of generations.

##### IA.L2-3.5.8[a] The number of generations before a password can be reused is specified {#ia-l2-3-5-8-a}

Yours. Determine if the number of generations during which a password cannot be reused is specified.



##### IA.L2-3.5.8[b] Reuse of passwords is prohibited during the specified number of generations {#ia-l2-3-5-8-b}

Yours. Determine if reuse of passwords is prohibited during the specified number of generations.



#### IA.L2-3.5.9 Temporary passwords {#ia-l2-3-5-9}

Allow temporary password use for system logons with an immediate change to a permanent password.

##### IA.L2-3.5.9[a] An immediate change to a permanent password is required after a temporary password is used {#ia-l2-3-5-9-a}

Yours. Determine if an immediate change to a permanent password is required when a temporary password is used for system logon.



#### IA.L2-3.5.10 Cryptographically protected passwords {#ia-l2-3-5-10}

Store and transmit only cryptographically-protected passwords.

##### IA.L2-3.5.10[a] Passwords are cryptographically protected in storage {#ia-l2-3-5-10-a}

We do it together. Determine if passwords are cryptographically protected in storage.

The organization stores passwords only as salted hashes made with an approved algorithm, and never in plain text.

Sign-in to the Unmanned app is handled by a managed sign-in service, so Unmanned does not store users’ passwords itself. Data that Unmanned stores is encrypted at rest.

##### IA.L2-3.5.10[b] Passwords are cryptographically protected in transit {#ia-l2-3-5-10-b}

We do it together. Determine if passwords are cryptographically protected in transit.

The organization sends passwords only over encrypted connections and does not send them in email or chat.

Unmanned’s connections are encrypted in transit.

#### IA.L2-3.5.11 Obscure feedback {#ia-l2-3-5-11}

Obscure feedback of authentication information.

##### IA.L2-3.5.11[a] Authentication information is obscured during authentication {#ia-l2-3-5-11-a}

Yours. Determine if authentication information is obscured during the authentication process.



### Maintenance (MA) {#cmmc-maintenance}

How an organization keeps its systems maintained and controls the tools, methods and people that do it, with where Unmanned helps.

#### MA.L2-3.7.1 Perform maintenance {#ma-l2-3-7-1}

Perform maintenance on organizational systems.

##### MA.L2-3.7.1[a] System maintenance is performed {#ma-l2-3-7-1-a}

We do it together. Determine if system maintenance is performed.

The organization performs maintenance on its systems on a defined schedule and when something fails. Maintenance includes installing operating system and application updates, repairing faults, checking storage and hardware health and restarting systems that have been running too long. Changes made during maintenance follow the organization’s change management process.

Unmanned performs routine maintenance on computers that run a sensor, including servers: weekly operating system and third-party updates, a weekly disk space check, a monthly battery health check and a daily check for whether a restart is needed. When a computer has run for seven (7) days, the user is asked to restart it. An optional pack adds system file repair and disk cleanup. Each action and its result is kept in the Unmanned audit history.

The organization’s security lead reviews maintenance results, follows up on failures and keeps the Unmanned history as evidence that maintenance took place.

#### MA.L2-3.7.2 System maintenance control {#ma-l2-3-7-2}

Provide controls on the tools, techniques, mechanisms, and personnel used to conduct system maintenance.

##### MA.L2-3.7.2[a] Maintenance tools are controlled {#ma-l2-3-7-2-a}

We do it together. Determine if tools used to conduct system maintenance are controlled.

The organization allows only approved tools to be used for maintenance. New maintenance tools, scripts and software are reviewed and approved by the security lead before use, and unapproved tools are removed.

Standard maintenance actions that Unmanned runs through sensors come from a defined set of scripts that Unmanned manages, so the same tools are used on every computer. A person in the Unmanned security operations center signs off on scripts, including any written for a specific computer, before they run. Unmanned records each action it runs.

The organization keeps a list of approved maintenance tools and reviews it at least once every twelve (12) months.

##### MA.L2-3.7.2[b] Maintenance techniques are controlled {#ma-l2-3-7-2-b}

We do it together. Determine if techniques used to conduct system maintenance are controlled.

The organization defines the techniques that may be used for maintenance, such as automated updates, remote support sessions and on-site repair, and states when each is allowed and who must approve it. Maintenance that could affect CUI is planned, approved and recorded before it is carried out.

Unmanned maintenance actions run on a fixed schedule, so the technique and timing are predictable. A restart is requested from the user and is not forced while someone is signed in.

Maintenance outside the standard schedule is approved by the system owner and recorded in a ticket or change record.

##### MA.L2-3.7.2[c] Maintenance mechanisms are controlled {#ma-l2-3-7-2-c}

We do it together. Determine if mechanisms used to conduct system maintenance are controlled.

The organization controls the mechanisms used to perform maintenance, such as remote management agents, administrative consoles and service accounts. Only approved mechanisms are installed, each is tied to an owner and each is removed when it is no longer needed.

On computers, the mechanism Unmanned uses is the sensor. Each sensor reports to Unmanned with its own token, so Unmanned can tell which device an action is for. Connections to cloud services use credentials the organization grants, and the organization can remove them at any time.

The security lead reviews the list of maintenance mechanisms at least once every twelve (12) months.

##### MA.L2-3.7.2[d] Maintenance personnel are controlled {#ma-l2-3-7-2-d}

We do it together. Determine if personnel used to conduct system maintenance are controlled.

The organization keeps a list of the people and companies authorized to perform maintenance on its systems, with the access each needs. Anyone not on the list may not perform maintenance, and the list is updated when people join, leave or change roles.

People at Unmanned who support the organization’s systems are part of that list. They are US-based, screened and trained, and what they do through the Unmanned app is recorded in the Unmanned audit history.

The security lead approves each addition and reviews the list at least once every twelve (12) months.

#### MA.L2-3.7.3 Equipment sanitization {#ma-l2-3-7-3}

Ensure equipment removed for off-site maintenance is sanitized of any CUI.

##### MA.L2-3.7.3[a] Equipment removed for off-site maintenance is sanitized of CUI {#ma-l2-3-7-3-a}

We do it together. Determine if equipment to be removed from organizational spaces for off-site maintenance is sanitized of any CUI.

Before any equipment leaves the organization’s control for repair, the organization removes CUI from it. It removes or securely erases storage devices, or keeps the storage device and sends only the other parts. The action is recorded with the equipment’s identifier and the date.

Unmanned does not erase devices. Its inventory of computers shows which device is being sent for repair, which helps the organization track it.

The security lead confirms sanitization before the equipment is released and keeps the record for at least one (1) year.

#### MA.L2-3.7.4 Media inspection {#ma-l2-3-7-4}

Check media containing diagnostic and test programs for malicious code before the media are used in organizational systems.

##### MA.L2-3.7.4[a] Diagnostic and test media are checked for malicious code {#ma-l2-3-7-4-a}

We do it together. Determine if media containing diagnostic and test programs are checked for malicious code before being used in organizational systems that process, store, or transmit CUI.

The organization checks any media that holds diagnostic or test programs, such as USB drives or discs from a repair provider, for malicious code before it is used in a system that processes, stores or transmits CUI. Media that cannot be checked is not used.

Unmanned does not inspect removable media. Sensors run a weekly threat scan on computers, which can find malicious code that reaches a machine.

The person who uses the media records the check, and the security lead reviews exceptions.

#### MA.L2-3.7.5 Nonlocal maintenance {#ma-l2-3-7-5}

Require multifactor authentication to establish nonlocal maintenance sessions via external network connections and terminate such connections when nonlocal maintenance is complete.

##### MA.L2-3.7.5[a] Multifactor authentication is used for nonlocal maintenance {#ma-l2-3-7-5-a}

We do it together. Determine if multifactor authentication is used to establish nonlocal maintenance sessions via external network connections.

The organization requires multifactor authentication for any maintenance session that starts from outside the organization’s network, including sessions by service providers. Sessions that cannot use multifactor authentication are not allowed.

People at Unmanned who connect to the organization’s systems for maintenance or support do so with approval and multifactor authentication, and their access is logged. When Unmanned pulls data from connected systems, it uses just-in-time credentials. Maintenance on computers is delivered by the sensor and is not an interactive remote session.

The security lead reviews the remote access methods in use at least once every twelve (12) months.

##### MA.L2-3.7.5[b] Nonlocal maintenance sessions are ended when maintenance is complete {#ma-l2-3-7-5-b}

We do it together. Determine if nonlocal maintenance sessions established via external network connections are terminated when nonlocal maintenance is complete.

The organization ends each nonlocal maintenance session when the work is finished, and closes the network connection and any temporary access that was opened for it. Sessions that stay open without activity end automatically.

Each maintenance action Unmanned runs on a computer runs to completion and ends, and the result is recorded in the Unmanned audit history. Access for Unmanned staff ends when the work is complete. Credentials Unmanned uses to pull data from connected systems are issued just in time, when the data is pulled.

The security lead reviews open remote sessions and temporary accounts at least once every month.

#### MA.L2-3.7.6 Maintenance personnel {#ma-l2-3-7-6}

Supervise the maintenance activities of maintenance personnel without required access authorization.

##### MA.L2-3.7.6[a] Maintenance personnel without authorization are supervised {#ma-l2-3-7-6-a}

Yours. Determine if maintenance personnel without required access authorization are supervised during maintenance activities.



### Media protection (MP) {#cmmc-media-protection}

How an organization protects, marks, moves and disposes of media that hold CUI, with how Unmanned protects the data it stores.

#### MP.L2-3.8.1 Media protection {#mp-l2-3-8-1}

Protect (i.e., physically control and securely store) system media containing CUI, both paper and digital.

##### MP.L2-3.8.1[a] Paper media containing CUI is physically controlled {#mp-l2-3-8-1-a}

Yours. Determine if paper media containing CUI is physically controlled.



##### MP.L2-3.8.1[b] Digital media containing CUI is physically controlled {#mp-l2-3-8-1-b}

We do it together. Determine if digital media containing CUI is physically controlled.

The organization keeps digital media that contain CUI, such as drives, tapes, discs and laptops, under physical control and does not leave them unattended in public places.

Unmanned’s hourly list of devices helps the organization keep track of computers that may hold CUI.

##### MP.L2-3.8.1[c] Paper media containing CUI is securely stored {#mp-l2-3-8-1-c}

Yours. Determine if paper media containing CUI is securely stored.



##### MP.L2-3.8.1[d] Digital media containing CUI is securely stored {#mp-l2-3-8-1-d}

We do it together. Determine if digital media containing CUI is securely stored.

The organization stores digital media that contain CUI securely: encrypted where possible, in locked areas and with access limited to authorized people.

Unmanned stores the data it holds for the organization encrypted at rest. Optional backups are kept encrypted in Amazon S3, and only admins on the organization’s account can reach them, only through the Unmanned app.

#### MP.L2-3.8.2 Media access {#mp-l2-3-8-2}

Limit access to CUI on system media to authorized users.

##### MP.L2-3.8.2[a] Access to CUI on system media is limited to authorized users {#mp-l2-3-8-2-a}

We do it together. Determine if access to CUI on system media is limited to authorized users.

The organization limits access to CUI on media to the people who are authorized for it. Access is based on role and is removed when it is no longer needed.

Files that Unmanned stores for the organization can be reached only by admins on the organization’s account and only through the Unmanned app, and every download is audited.

#### MP.L2-3.8.3 Media disposal {#mp-l2-3-8-3}

Sanitize or destroy system media containing CUI before disposal or release for reuse.

##### MP.L2-3.8.3[a] Media containing CUI is sanitized or destroyed before disposal {#mp-l2-3-8-3-a}

Yours. Determine if system media containing CUI is sanitized or destroyed before disposal.



##### MP.L2-3.8.3[b] Media containing CUI is sanitized before it is released for reuse {#mp-l2-3-8-3-b}

Yours. Determine if system media containing CUI is sanitized before it is released for reuse.



#### MP.L2-3.8.4 Media markings {#mp-l2-3-8-4}

Mark media with necessary CUI markings and distribution limitations.

##### MP.L2-3.8.4[a] Media containing CUI is marked with CUI markings {#mp-l2-3-8-4-a}

Yours. Determine if media containing CUI is marked with applicable CUI markings.



##### MP.L2-3.8.4[b] Media containing CUI is marked with distribution limitations {#mp-l2-3-8-4-b}

Yours. Determine if media containing CUI is marked with distribution limitations.



#### MP.L2-3.8.5 Media accountability {#mp-l2-3-8-5}

Control access to media containing CUI and maintain accountability for media during transport outside of controlled areas.

##### MP.L2-3.8.5[a] Access to media containing CUI is controlled {#mp-l2-3-8-5-a}

We do it together. Determine if access to media containing CUI is controlled.

The organization controls who can handle and move media that contain CUI. A person must be authorized, and movement is recorded.

Unmanned controls access to the files it stores. Only admins on the organization’s account can reach them.

##### MP.L2-3.8.5[b] Accountability for media containing CUI is maintained during transport outside controlled areas {#mp-l2-3-8-5-b}

We do it together. Determine if accountability for media containing CUI is maintained during transport outside of controlled areas.

The organization keeps track of media that contain CUI while they are moved outside controlled areas, using a record of who has them, where they went and when they arrived.

Unmanned audits downloads of the files it stores. For the organization’s own media, the organization keeps the transport record.

#### MP.L2-3.8.6 Portable storage encryption {#mp-l2-3-8-6}

Implement cryptographic mechanisms to protect the confidentiality of CUI stored on digital media during transport unless otherwise protected by alternative physical safeguards.

##### MP.L2-3.8.6[a] The confidentiality of CUI on digital media is protected during transport {#mp-l2-3-8-6-a}

We do it together. Determine if the confidentiality of CUI stored on digital media is protected during transport using cryptographic mechanisms or alternative physical safeguards.

The organization protects CUI on digital media in transport with encryption, or with physical safeguards such as a locked case and a trusted courier when encryption is not possible.

On Macs, Unmanned reports whether disk encryption (FileVault) is on, so the organization can see which laptops are not encrypted. Unmanned encrypts data in transit.

#### MP.L2-3.8.7 Removable media {#mp-l2-3-8-7}

Control the use of removable media on system components.

##### MP.L2-3.8.7[a] The use of removable media on system components is controlled {#mp-l2-3-8-7-a}

Yours. Determine if the use of removable media on system components is controlled.



#### MP.L2-3.8.8 Shared media {#mp-l2-3-8-8}

Prohibit the use of portable storage devices when such devices have no identifiable owner.

##### MP.L2-3.8.8[a] The use of portable storage devices with no identifiable owner is prohibited {#mp-l2-3-8-8-a}

Yours. Determine if the use of portable storage devices is prohibited when such devices have no identifiable owner.



#### MP.L2-3.8.9 Protect backups {#mp-l2-3-8-9}

Protect the confidentiality of backup CUI at storage locations.

##### MP.L2-3.8.9[a] The confidentiality of backup CUI is protected at storage locations {#mp-l2-3-8-9-a}

We do it together. Determine if the confidentiality of backup CUI is protected at storage locations.

The organization protects the confidentiality of backups that contain CUI. Backups are encrypted, kept in a separate location from the data they protect, and available only to the people who need them. Restores are tested at least once every twelve (12) months.

If the organization turns on the optional backup, Unmanned backs up its Google and Microsoft files every day at 5:30 PM EST. Backups are encrypted at rest in Amazon S3 and kept for 90 days by default. Only admins on the organization’s account can reach them, and only through the Unmanned app. Every download is audited. The organization can ask for a different retention period.

### Personnel security (PS) {#cmmc-personnel-security}

How an organization screens people before they get access and protects its systems when people leave or change roles, with where Unmanned helps.

#### PS.L2-3.9.1 Screen individuals {#ps-l2-3-9-1}

Screen individuals prior to authorizing access to organizational systems containing CUI.

##### PS.L2-3.9.1[a] Individuals are screened before they get access {#ps-l2-3-9-1-a}

We do it together. Determine if individuals are screened prior to authorizing access to organizational systems containing CUI.

The organization screens every individual, including employees, contractors and temporary staff, before authorizing access to systems that contain CUI. Screening follows applicable law and includes at least identity verification and a background check appropriate to the role. Access is not granted until screening is complete.

Unmanned does not screen the organization’s people. Unmanned’s own staff who can reach the organization’s data are screened before they are given access. Its hourly list of identities across connected services lets the organization check that every account belongs to someone who has been screened and approved.

Human resources or the hiring manager records that screening was completed and tells the security lead before access is requested. The record is kept for the period the organization’s contracts require.

#### PS.L2-3.9.2 Personnel actions {#ps-l2-3-9-2}

Ensure that organizational systems containing CUI are protected during and after personnel actions such as terminations and transfers.

##### PS.L2-3.9.2[a] A process ends access and credentials with personnel actions {#ps-l2-3-9-2-a}

Yours. Determine if a policy and/or process for terminating system access and any credentials coincident with personnel actions is established.



##### PS.L2-3.9.2[b] Access and credentials are ended in line with personnel actions {#ps-l2-3-9-2-b}

We do it together. Determine if system access and credentials are terminated consistent with personnel actions such as termination or transfer.

The organization disables or removes a person’s accounts, tokens, keys and other credentials in line with the termination or transfer, and records when each was done. Accounts that remain active after the person has left are treated as a security issue and investigated.

Unmanned flags stale and inactive accounts in Google and Microsoft every hour, so a missed removal is caught. Unmanned does not itself remove access based on human resources events.

The security lead keeps a record of each removal and checks the list of accounts Unmanned flags against the list of departures.

##### PS.L2-3.9.2[c] Systems are protected during and after personnel transfers {#ps-l2-3-9-2-c}

We do it together. Determine if the system is protected during and after personnel transfer actions.

When someone transfers to a new role, the organization reviews their access, removes access the new role does not need and grants new access only through the normal approval process. Access held for the old role is not kept as a convenience.

Unmanned shows administrator accounts and recent activity across connected services, and flags too many administrators, so an access that should have ended after a transfer is easier to see. Changes Unmanned is involved in are kept in its audit history.

The manager and the security lead confirm the access change in writing, and the access reviews in the organization’s access control policy check it again.

### Physical protection (PE) {#cmmc-physical-protection}

Where Unmanned supports an organization’s physical protection of its systems and work sites.

#### PE.L2-3.10.1 Limit physical access {#pe-l2-3-10-1}

Limit physical access to organizational systems, equipment, and the respective operating environments to authorized individuals.

##### PE.L2-3.10.1[a] Authorized individuals allowed physical access are identified {#pe-l2-3-10-1-a}

Yours. Determine if authorized individuals allowed physical access are identified.



##### PE.L2-3.10.1[b] Physical access to systems is limited to authorized individuals {#pe-l2-3-10-1-b}

Yours. Determine if physical access to organizational systems is limited to authorized individuals.



##### PE.L2-3.10.1[c] Physical access to equipment is limited to authorized individuals {#pe-l2-3-10-1-c}

We do it together. Determine if physical access to equipment is limited to authorized individuals.

The organization limits physical access to equipment such as servers, network devices, storage and laptops. Equipment is kept in locked rooms, racks or cabinets where practical, and portable equipment is not left unattended in public places or in vehicles.

Unmanned keeps an hourly inventory of the computers and accounts it can see through connected services, which helps the organization notice missing or unexpected equipment.

People report lost or unattended equipment to the security lead right away, as required by the organization’s asset management policy.

##### PE.L2-3.10.1[d] Physical access to operating environments is limited to authorized individuals {#pe-l2-3-10-1-d}

Yours. Determine if physical access to operating environments is limited to authorized individuals.



#### PE.L2-3.10.2 Monitor facility {#pe-l2-3-10-2}

Protect and monitor the physical facility and support infrastructure for organizational systems.

##### PE.L2-3.10.2[a] The physical facility is protected {#pe-l2-3-10-2-a}

Yours. Determine if the physical facility where organizational systems reside is protected.



##### PE.L2-3.10.2[b] Support infrastructure is protected {#pe-l2-3-10-2-b}

We do it together. Determine if the support infrastructure for organizational systems is protected.

The organization protects the infrastructure that supports its systems, including power, cooling, network cabling and equipment closets, from damage, tampering and loss. Critical systems have backup power or an orderly shutdown plan where an outage would harm availability.

Unmanned does not protect this infrastructure. Its service outage checks for connected cloud and network services run every 15 minutes, which can show when a provider’s infrastructure fails.

The facilities manager inspects support infrastructure at least once every twelve (12) months and after any incident.

##### PE.L2-3.10.2[c] The physical facility is monitored {#pe-l2-3-10-2-c}

Yours. Determine if the physical facility where organizational systems reside is monitored.



##### PE.L2-3.10.2[d] Support infrastructure is monitored {#pe-l2-3-10-2-d}

We do it together. Determine if the support infrastructure for organizational systems is monitored.

The organization monitors its support infrastructure, such as power, cooling, network equipment and closets, for failure and unsafe conditions. Alerts go to a named person who can act on them.

Unmanned does not monitor the organization’s power or cooling. For connected cloud and network services, it checks for service outages every 15 minutes and raises a signal when it finds one.

The facilities manager keeps a list of monitored systems and who receives alerts, and reviews it at least once every twelve (12) months.

#### PE.L2-3.10.3 Escort visitors {#pe-l2-3-10-3}

Escort visitors and monitor visitor activity.

##### PE.L2-3.10.3[a] Visitors are escorted {#pe-l2-3-10-3-a}

Yours. Determine if visitors are escorted.



##### PE.L2-3.10.3[b] Visitor activity is monitored {#pe-l2-3-10-3-b}

Yours. Determine if visitor activity is monitored.



#### PE.L2-3.10.4 Physical access logs {#pe-l2-3-10-4}

Maintain audit logs of physical access.

##### PE.L2-3.10.4[a] Audit logs of physical access are maintained {#pe-l2-3-10-4-a}

Yours. Determine if audit logs of physical access are maintained.



#### PE.L2-3.10.5 Manage physical access {#pe-l2-3-10-5}

Control and manage physical access devices.

##### PE.L2-3.10.5[a] Physical access devices are identified {#pe-l2-3-10-5-a}

Yours. Determine if physical access devices are identified.



##### PE.L2-3.10.5[b] Physical access devices are controlled {#pe-l2-3-10-5-b}

We do it together. Determine if physical access devices are controlled.

The organization controls how physical access devices are issued, used and returned. Devices are issued only to authorized people, are not shared or copied and are returned when someone leaves. Lost devices are reported right away and disabled.

Unmanned has no part in this. It can help only indirectly: its list of accounts that stay active after someone leaves is a reminder to also check that their keys and badges were returned.

The facilities manager records each issue, return and loss.

##### PE.L2-3.10.5[c] Physical access devices are managed {#pe-l2-3-10-5-c}

Yours. Determine if physical access devices are managed.



#### PE.L2-3.10.6 Alternative work sites {#pe-l2-3-10-6}

Enforce safeguarding measures for CUI at alternate work sites

##### PE.L2-3.10.6[a] Safeguards for CUI at alternate work sites are defined {#pe-l2-3-10-6-a}

We do it together. Determine if safeguarding measures for CUI are defined for alternate work sites.

The organization defines the safeguards that apply when CUI is handled at alternate work sites, such as home offices, travel locations and shared workspaces. They include using only approved devices, keeping screens private, locking the screen when away, storing paper and devices securely and using approved networks.

Unmanned supports remote workers through the sensor. It can ask the user to restart a computer that has run too long, report disk encryption status on Macs and enforce a security baseline of built-in protection once a month.

The organization communicates the safeguards to everyone who works away from the office and reviews them at least once every twelve (12) months.

##### PE.L2-3.10.6[b] Safeguards for CUI at alternate work sites are enforced {#pe-l2-3-10-6-b}

We do it together. Determine if safeguarding measures for CUI are enforced for alternate work sites.

The organization enforces the safeguards for alternate work sites. People acknowledge them before they work remotely, devices used there must be managed and encrypted and breaches of the safeguards are handled under the code of conduct and the incident response plan.

Unmanned enforces the security baseline once a month on computers that run a sensor and keeps the result in its audit history. Settings Unmanned checks but does not change, such as disk encryption on Macs, are reported so the organization can act.

The security lead reviews Unmanned’s results for remote computers and follows up on any that fall out of line.

### Risk assessment (RA) {#cmmc-risk-assessment}

How an organization assesses risk and finds and fixes vulnerabilities, with how Unmanned supports each step.

#### RA.L2-3.11.1 Risk assessments {#ra-l2-3-11-1}

Periodically assess the risk to organizational operations (including mission, functions, image, or reputation), organizational assets, and individuals, resulting from the operation of organizational systems and the associated processing, storage, or transmission of CUI.

##### RA.L2-3.11.1[a] Risk assessment frequency is defined {#ra-l2-3-11-1-a}

We do it together. Determine if the frequency to assess risk to organizational operations, organizational assets, and individuals is defined.

The organization defines the frequency of risk assessments as follows: a formal risk assessment of all systems that process, store or transmit Controlled Unclassified Information (CUI) is performed at least once every twelve (12) months, and additionally whenever a significant change occurs. Significant changes include the introduction of a new system or cloud service in the CUI environment, a material change in architecture or hosting, a new contract involving CUI, a major security incident or the discovery of a threat or vulnerability that materially changes the organization’s exposure.

Between formal assessments, risk is evaluated continuously. Unmanned ingests data from the organization’s connected technology, assets and infrastructure, including cloud services, identity providers, endpoints, servers, websites, domains and SaaS applications, and maintains a current inventory with associated security telemetry, alerts and findings. This continuous view keeps the assessment inputs current and ensures that the annual cycle begins from live data rather than stale records.

The organization’s designated security or compliance lead is responsible for owning the risk assessment policy, confirming the defined frequency and approving any change to it. The policy is reviewed annually, at the same time as the formal risk assessment.

##### RA.L2-3.11.1[b] Risk is assessed at the defined frequency {#ra-l2-3-11-1-b}

We do it together. Determine if risk to organizational operations, organizational assets, and individuals resulting from the operation of an organizational system that processes, stores, or transmits CUI is assessed with the defined frequency.

The organization performs the risk assessment on the schedule defined in RA.L2-3.11.1[a]. Each assessment considers risk to organizational operations (including mission, functions, image and reputation), organizational assets and individuals arising from the operation of systems that process, store or transmit CUI. Assessments identify threats, vulnerabilities, likelihood and impact, and produce a prioritized list of risks with a treatment decision (mitigate, accept, transfer or avoid) for each.

Unmanned supplies the primary evidence for each assessment. This includes the asset and identity inventory, vulnerability scan results, penetration testing and internal red team findings, security alert and incident history and the audit trail of event data and sign-ins (retained for 90 days by default, with a different period available on request). Unmanned security analysts and AI incident response also surface the threats actually observed against the organization’s environment, which grounds the assessment in real activity instead of generic assumptions.

The results of each assessment are documented, reviewed and approved by organization leadership, and retained as evidence. Risks accepted by leadership are recorded with the rationale and an expiration or review date. Identified risks that require remediation are tracked through the vulnerability and remediation process described in RA.L2-3.11.3.

#### RA.L2-3.11.2 Vulnerability scans {#ra-l2-3-11-2}

Scan for vulnerabilities in organizational systems and applications periodically and when new vulnerabilities affecting those systems and applications are identified.

##### RA.L2-3.11.2[a] Vulnerability scan frequency is defined {#ra-l2-3-11-2-a}

We do it together. Determine if the frequency to scan for vulnerabilities in organizational systems and applications is defined.

The organization defines the frequency of vulnerability scanning as follows: Unmanned collects security alerts every 5 minutes, event logs every 10 minutes, service outages every 15 minutes, identities and policy infringements every hour and file backups and public exposures every 24 hours. Every connected source is therefore refreshed at least once every 24 hours. In addition, scans are triggered on demand when a new vulnerability affecting the organization’s systems or applications is identified, when a significant change is made to the environment or after a security incident.

This frequency is delivered by Unmanned, which performs security testing 24 hours a day, seven days a week. It scans the organization’s public exposures every 24 hours, checks cloud and identity configuration every hour and runs a threat scan on computers that run a sensor every week. Domains Unmanned learns about from connected services are brought into scanning without manual enrollment.

The organization’s security lead is responsible for confirming that all CUI-relevant assets are in scope, and that the defined frequency is documented and reviewed at least annually. Any proposed decrease in scanning frequency requires written approval from the security lead and a documented risk justification.

##### RA.L2-3.11.2[b] Systems are scanned at the defined frequency {#ra-l2-3-11-2-b}

We do it. Determine if vulnerability scans are performed on organizational systems with the defined frequency.

The organization scans all in-scope organizational systems for vulnerabilities at the frequency defined in RA.L2-3.11.2[a]. In-scope systems include endpoints, servers, network and perimeter devices, cloud infrastructure, identity providers and databases that process, store or transmit CUI or that provide security protection for systems that do.

Unmanned performs this scanning continuously as part of its 24/7 security testing program. Scanning includes a daily scan of the organization’s public exposures and perimeter penetration testing, with human sign-off before higher-risk perimeter testing activities are carried out. Cloud and identity settings are checked every hour, and sensors apply updates to computers and report on their state.

Scan results are recorded in the Unmanned app and are available to the organization as evidence. Scan failures, coverage gaps or assets that cannot be scanned are investigated and either corrected or documented as exceptions by the security lead. Scan history is retained to demonstrate that scanning occurred at the defined frequency.

##### RA.L2-3.11.2[c] Applications are scanned at the defined frequency {#ra-l2-3-11-2-c}

We do it. Determine if vulnerability scans are performed on applications with the defined frequency.

The organization scans all in-scope applications for vulnerabilities at the frequency defined in RA.L2-3.11.2[a]. In-scope applications include websites and web applications, internet-facing services and SaaS and internally hosted applications that process, store or transmit CUI or that are part of the CUI environment’s security boundary.

Unmanned performs application and perimeter testing on an ongoing basis as part of its 24/7 security testing, covering the organization’s websites, domains and exposed services. Findings are recorded against the asset they affect. Internal red team assessments add to automated scanning by testing workstations for their biggest weaknesses, and a person signs off on the tests.

New and changed applications appear in the Unmanned asset inventory and are flagged whenever they raise a security concern, so the organization does not have to notify Unmanned separately. Applications developed by or for the organization are additionally subject to the organization’s secure development practices prior to release. Application scan results and any exceptions are documented and retained as evidence.

##### RA.L2-3.11.2[d] Systems are scanned when new vulnerabilities are identified {#ra-l2-3-11-2-d}

We do it together. Determine if vulnerability scans are performed on organizational systems when new vulnerabilities are identified.

In addition to scheduled scanning, the organization scans affected systems when a new vulnerability is identified that could affect them. New vulnerabilities are identified through vendor security advisories, public vulnerability disclosures, government and industry threat intelligence and findings produced by Unmanned analysts and threat hunting activity.

Unmanned scans the organization’s public exposures every 24 hours, so a weakness that its checks cover is found at the next scan. Unmanned analysts review findings as they arrive, and each is recorded as a signal.

The results of event-driven scans are recorded and fed into the remediation process in RA.L2-3.11.3. Records of the triggering vulnerability, the scan performed and the outcome are retained to demonstrate that scanning occurs when new vulnerabilities are identified.

##### RA.L2-3.11.2[e] Applications are scanned when new vulnerabilities are identified {#ra-l2-3-11-2-e}

We do it together. Determine if vulnerability scans are performed on applications when new vulnerabilities are identified.

The organization scans affected applications when a new vulnerability is identified that could affect them, including vulnerabilities in application frameworks, libraries, web servers and third-party components. Triggers include vendor advisories, public disclosures, threat intelligence and findings from Unmanned security analysts or red team assessments.

Unmanned scans the organization’s public websites and exposed services every 24 hours, so a weakness that its checks cover is found at the next scan. These perimeter-facing applications are the focus of the scan because they are the most exposed to external attackers.

Application owners are notified of confirmed findings and are expected to respond within the remediation timelines in RA.L2-3.11.3. Records of the triggering vulnerability, the application scan performed and its results are retained as evidence.

#### RA.L2-3.11.3 Vulnerability remediation {#ra-l2-3-11-3}

Remediate vulnerabilities in accordance with risk assessments.

##### RA.L2-3.11.3[a] Vulnerabilities are identified {#ra-l2-3-11-3-a}

We do it. Determine if vulnerabilities are identified.

The organization identifies vulnerabilities in its systems and applications through a combination of continuous automated vulnerability scanning, perimeter penetration testing, internal red team assessments, review of vendor and public advisories and monitoring of endpoint patch and configuration status. Identification is a continuous activity, not a periodic one.

Unmanned brings its scan results, alerts and configuration findings into one list of signals. Each signal is recorded with the affected asset, its source, the supporting evidence and the date it was found. Unmanned security analysts review findings, and an AI investigation reads the related audit and event logs to judge whether a finding is a real threat, which gives it an earlier due time.

Identified vulnerabilities are made available to the organization’s security lead and to the owners of affected assets. The record of identified vulnerabilities is retained and serves as the input to the risk-based remediation process defined in RA.L2-3.11.3[b].

##### RA.L2-3.11.3[b] Vulnerabilities are remediated in accordance with risk assessments {#ra-l2-3-11-3-b}

We do it together. Determine if vulnerabilities are remediated in accordance with risk assessments.

The organization remediates identified vulnerabilities according to risk, using the severity of the vulnerability, the criticality of the affected asset (with CUI systems prioritized), exposure to the internet and evidence of active exploitation. Every finding is resolved within thirty (30) days in one of three ways: it is remediated, its risk is accepted by the organization or Unmanned closes it. Vulnerabilities known to be actively exploited are remediated on an accelerated basis.

Unmanned supports remediation by triaging findings immediately through human analysts and AI and by responding within defined service levels: sixty (60) minutes for critical items and twenty-four (24) hours for high and medium items. Its US-based security operations center staffs these service levels around the clock. Remediation guidance is provided, and sensors patch workstations and servers, which closes common gaps such as missing patches. Where a fix cannot be applied within thirty (30) days, the risk is accepted in writing and compensating controls are put in place.

The organization’s security lead reviews open vulnerabilities against the timelines, approves any risk acceptance or exception in writing with a defined review date and verifies remediation through re-scanning. Remediation status, exceptions and verification results are retained as evidence, and unresolved items feed into the next formal risk assessment under RA.L2-3.11.1.

### Security assessment (CA) {#cmmc-security-assessment}

How an organization assesses and monitors its security controls, fixes what it finds and keeps a system security plan, with how Unmanned supports each step.

#### CA.L2-3.12.1 Security control assessment {#ca-l2-3-12-1}

Periodically assess the security controls in organizational systems to determine if the controls are effective in their application.

##### CA.L2-3.12.1[a] The frequency of security control assessments is defined {#ca-l2-3-12-1-a}

We do it together. Determine if the frequency of security control assessments is defined.

The organization defines the frequency of security control assessments as follows: every security control that protects CUI is assessed at least once every twelve (12) months, and again after a significant change such as a new system or cloud service, a change in architecture or a major security incident. An assessment checks whether each control is in place and working as intended.

Between assessments, Unmanned keeps the picture current. It collects data from the organization’s connected services every 5 minutes to every 24 hours, raises a signal when a control is not working as expected and sends a monthly security report that summarizes what was found and how it was resolved.

The organization’s security lead owns the schedule, confirms it at least once every twelve (12) months and approves any change to it.

##### CA.L2-3.12.1[b] Security controls are assessed at the defined frequency {#ca-l2-3-12-1-b}

We do it together. Determine if security controls are assessed with the defined frequency to determine if the controls are effective in their application.

The organization assesses its security controls on the schedule defined in CA.L2-3.12.1[a]. The assessment compares each control with its requirement, records whether the control is effective and notes the evidence, such as configuration records, logs, scan results and test results. Where practical, assessors are independent of the people who run the control.

Unmanned supplies much of the evidence. Its audit history, findings, asset inventory and testing results show how controls behaved, and people in the Unmanned security operations center sign off on the tests Unmanned runs. The compliance view in the Unmanned app lists each requirement with an owner and a link to the policy or evidence that covers it, and shows how ready the organization is as a percentage.

The security lead records each assessment’s result, shares it with leadership and keeps it as evidence for at least one (1) year, or longer if the organization’s contracts require.

#### CA.L2-3.12.2 Plan of action {#ca-l2-3-12-2}

Develop and implement plans of action designed to correct deficiencies and reduce or eliminate vulnerabilities in organizational systems.

##### CA.L2-3.12.2[a] Deficiencies and vulnerabilities to address are identified {#ca-l2-3-12-2-a}

We do it together. Determine if deficiencies and vulnerabilities to be addressed by the plan of action are identified.

The organization identifies the deficiencies and vulnerabilities that need to be addressed from every source: control assessments, vulnerability scans, penetration tests, audits, incidents and recommendations from Unmanned. Each is recorded with what it affects, how serious it is and who owns it.

Unmanned records each finding as a signal with the affected asset, the severity and the date it was found, and shows its status. Public exposures are scanned every 24 hours, and policy findings and security alerts are collected between every 5 minutes and every hour.

The security lead reviews the list of open items at least once every month, alongside the Unmanned monthly report.

##### CA.L2-3.12.2[b] A plan of action is developed to correct deficiencies {#ca-l2-3-12-2-b}

We do it together. Determine if a plan of action is developed to correct identified deficiencies and reduce or eliminate identified vulnerabilities.

For each identified deficiency the organization develops a plan of action that says what will be done, who is responsible, what is needed and when it will be finished. Every item is resolved within thirty (30) days in one of three ways: it is remediated, its risk is accepted in writing by the organization’s leadership or Unmanned closes it. An item that cannot be fixed in that time has its risk accepted with a review date, and compensating controls are put in place.

Unmanned gives each signal a due time and a status. The status shows whether an item is open, accepted as a risk by the organization or closed, and the monthly report lists what is resolved, accepted and still outstanding.

The owner of each item records the plan in the organization’s ticket or tracking system, and the security lead approves any accepted risk and sets its review date.

##### CA.L2-3.12.2[c] The plan of action is implemented {#ca-l2-3-12-2-c}

We do it together. Determine if the plan of action is implemented to correct identified deficiencies and reduce or eliminate identified vulnerabilities.

The organization carries out each plan of action, tracks it until it is finished and verifies that the fix worked, for example by scanning again or testing the control. Items that are overdue are escalated to the security lead and then to leadership.

Unmanned tracks each item to resolution. Sensors patch workstations and servers, and public exposures are scanned every 24 hours, which shows whether a fix worked. The monthly report states plainly what is resolved and what is not, and does not describe an unresolved issue as resolved.

The security lead keeps the completed plans as evidence and includes any that stayed open in the next control assessment.

#### CA.L2-3.12.3 Security control monitoring {#ca-l2-3-12-3}

Monitor security controls on an ongoing basis to ensure the continued effectiveness of the controls.

##### CA.L2-3.12.3[a] Security controls are monitored on an ongoing basis {#ca-l2-3-12-3-a}

We do it. Determine if security controls are monitored on an ongoing basis to ensure the continued effectiveness of those controls.

The organization monitors its security controls on an ongoing basis, not only at assessment time. Monitoring covers whether controls are still configured and working, whether new weaknesses have appeared and whether changes have weakened a control. Results are reviewed at least once every month, and problems are handled under CA.L2-3.12.2.

Unmanned monitors continuously. It collects security alerts every 5 minutes, event logs every 10 minutes, service outages every 15 minutes, identities and policy findings every hour and file backups and public exposures every 24 hours. Its US-based security operations center works the resulting signals around the clock.

The organization reviews the Unmanned monthly report and the compliance view in the Unmanned app, and treats a requirement that falls out of ready as a deficiency to address.

#### CA.L2-3.12.4 System security plan {#ca-l2-3-12-4}

Develop, document, and periodically update system security plans that describe system boundaries, system environments of operation, how security requirements are implemented, and the relationships with or connections to other systems.

##### CA.L2-3.12.4[a] A system security plan is developed {#ca-l2-3-12-4-a}

We do it together. Determine if a system security plan is developed.

The organization develops a system security plan for each system that processes, stores or transmits CUI. The plan describes the system, who owns it, what it is used for and how each security requirement is met.

Unmanned does not write the plan. It supplies much of what goes into it: the inventory of assets, the list of connected sources and the requirement-by-requirement view with an owner and a link to the policy for each.

The security lead owns the plan, and the system owner approves it before it is used.

##### CA.L2-3.12.4[b] The system boundary is described and documented {#ca-l2-3-12-4-b}

We do it together. Determine if the system boundary is described and documented in the system security plan.

The plan describes the system boundary: which users, devices, networks, cloud services and locations are inside the system and which are outside. The boundary includes any service provider that stores or processes CUI for the organization, and any provider that protects those systems. Unmanned is the second kind: it holds security protection data. If the organization turns on the optional backup, Unmanned is also the first kind, because backups of the organization’s files may include CUI.

Unmanned’s asset inventory, refreshed every hour, lists the identities, domains and devices Unmanned can see through connected sources and sensors. Items Unmanned cannot see, such as network equipment and paper records, are added by the organization.

The boundary is shown in a diagram and a list, and it is checked whenever the system changes.

##### CA.L2-3.12.4[c] The system environment of operation is described and documented {#ca-l2-3-12-4-c}

We do it together. Determine if the system environment of operation is described and documented in the system security plan.

The plan describes the environment in which the system operates: where it is hosted, the main hardware, software and services, the types of users and the physical and network conditions. It states what depends on what.

Unmanned’s inventory and list of connected sources show the cloud services, identity systems and endpoints in use, which gives the organization an accurate base for this section. Unmanned itself runs on Amazon Web Services.

The system owner reviews this description whenever a major component is added or removed.

##### CA.L2-3.12.4[d] Requirements approved as non-applicable are identified {#ca-l2-3-12-4-d}

We do it together. Determine if the security requirements identified and approved by the designated authority as non-applicable are identified.

The plan lists any security requirement that the organization has decided does not apply, with the reason and the approval of the designated authority. A requirement is never marked as not applicable only because it is hard to meet.

Unmanned does not record non-applicable requirements. Its compliance view shows every requirement as open until an owner and a link are added, so the organization keeps this list in the plan.

The security lead reviews the list at least once every twelve (12) months.

##### CA.L2-3.12.4[e] How each security requirement is implemented is described and documented {#ca-l2-3-12-4-e}

We do it together. Determine if the method of security requirement implementation is described and documented in the system security plan.

For each requirement the plan describes how it is implemented: who does it, what tool or process is used and where the evidence is found.

Unmanned’s compliance view gives each requirement an owner and a link to the policy that covers it. The plan on this page describes what Unmanned does, so the system security plan can refer to it.

The organization adds the details that are specific to its own systems and keeps the plan consistent with its own policies.

##### CA.L2-3.12.4[f] Relationships with other systems are described and documented {#ca-l2-3-12-4-f}

We do it together. Determine if the relationship with or connection to other systems is described and documented in the system security plan.

The plan describes every connection between the system and other systems, including cloud services, vendors and service providers, what data flows over each connection and how it is protected.

Unmanned lists each source it is connected to, and uses just-in-time credentials whenever it pulls data from them. The list of connected sources is a ready starting point for this section.

The system owner approves each connection before it is made and removes the entry when a connection ends.

##### CA.L2-3.12.4[g] The frequency to update the plan is defined {#ca-l2-3-12-4-g}

We do it together. Determine if the frequency to update the system security plan is defined.

The organization defines how often the plan is updated: at least once every twelve (12) months, and after any significant change to the system, its boundary or its connections.

Unmanned’s monthly report and its continuously updated inventory show when the system has changed, so a change that should trigger an update is easier to spot.

The security lead owns the update schedule, and the system owner approves it.

##### CA.L2-3.12.4[h] The plan is updated at the defined frequency {#ca-l2-3-12-4-h}

We do it together. Determine if the system security plan is updated with the defined frequency.

The organization updates the plan on the schedule in CA.L2-3.12.4[g]. Each update records the date, what changed and who approved it, and earlier versions are kept.

Unmanned does not update the plan. The organization can use Unmanned’s inventory, list of connected sources and compliance view to check that the plan still matches the system.

The security lead confirms that the update was done and keeps the approval as evidence.

### System and communications protection (SC) {#cmmc-system-and-communications-protection}

How an organization protects communications and data at its boundaries and at rest, with where Unmanned helps.

#### SC.L2-3.13.1 Boundary protection {#sc-l2-3-13-1}

Monitor, control, and protect communications (i.e., information transmitted or received by organizational systems) at the external boundaries and key internal boundaries of organizational systems.

##### SC.L2-3.13.1[a] The external system boundary is defined {#sc-l2-3-13-1-a}

We do it together. Determine if the external system boundary is defined.

The organization defines the external boundary of its system: which systems, networks, cloud services and locations are inside it and where it meets the outside world.

Unmanned’s inventory and list of connected sources give the organization a starting list of what is inside the boundary, and the Unmanned platform is part of the organization’s security protection boundary because it holds security protection data about those systems. It holds CUI only if the organization turns on the optional backup of its files.

##### SC.L2-3.13.1[b] Key internal system boundaries are defined {#sc-l2-3-13-1-b}

Yours. Determine if key internal system boundaries are defined.



##### SC.L2-3.13.1[c] Communications are monitored at the external boundary {#sc-l2-3-13-1-c}

We do it together. Determine if communications are monitored at the external system boundary.

The organization monitors traffic where its system meets the outside world, with firewalls, intrusion detection and logs, and reviews alerts.

Unmanned collects alerts and events from connected services, including Cloudflare and AWS, every 5 to 10 minutes, and scans public exposures every 24 hours. Unmanned does not watch network traffic itself.

##### SC.L2-3.13.1[d] Communications are monitored at key internal boundaries {#sc-l2-3-13-1-d}

Yours. Determine if communications are monitored at key internal boundaries.



##### SC.L2-3.13.1[e] Communications are controlled at the external boundary {#sc-l2-3-13-1-e}

We do it together. Determine if communications are controlled at the external system boundary.

The organization controls traffic at its external boundary with firewalls and access rules that allow only what is needed.

Unmanned’s public exposure scan every 24 hours shows what is reachable from the internet, which helps the organization check its rules. Firewall rules are set in the organization’s own tools.

##### SC.L2-3.13.1[f] Communications are controlled at key internal boundaries {#sc-l2-3-13-1-f}

Yours. Determine if communications are controlled at key internal boundaries.



##### SC.L2-3.13.1[g] Communications are protected at the external boundary {#sc-l2-3-13-1-g}

We do it together. Determine if communications are protected at the external system boundary.

The organization protects communications that cross its external boundary, for example with encryption and secure gateways.

Unmanned encrypts data in transit when it communicates with the organization’s services, and its scans check public sites for weak encryption settings.

##### SC.L2-3.13.1[h] Communications are protected at key internal boundaries {#sc-l2-3-13-1-h}

Yours. Determine if communications are protected at key internal boundaries.



#### SC.L2-3.13.2 Security engineering {#sc-l2-3-13-2}

Employ architectural designs, software development techniques, and systems engineering principles that promote effective information security within organizational systems.

##### SC.L2-3.13.2[a] Architectural designs that promote security are identified {#sc-l2-3-13-2-a}

We do it together. Determine if architectural designs that promote effective information security are identified.

The organization identifies the architectural designs that promote security, such as layered defenses, network segmentation, least privilege and secure defaults, and follows them for systems that handle CUI.

Unmanned is built on managed cloud services and keeps each customer’s data separate by account. It encrypts stored data and uses just-in-time credentials to pull data from the organization’s systems.

##### SC.L2-3.13.2[b] Software development techniques that promote security are identified {#sc-l2-3-13-2-b}

Yours. Determine if software development techniques that promote effective information security are identified.



##### SC.L2-3.13.2[c] Systems engineering principles that promote security are identified {#sc-l2-3-13-2-c}

We do it together. Determine if systems engineering principles that promote effective information security are identified.

The organization identifies the engineering principles it applies, such as least privilege, defense in depth and fail-safe defaults.

Unmanned applies least privilege in how it connects: it uses just-in-time credentials whenever it pulls data from one of the organization’s systems.

##### SC.L2-3.13.2[d] Identified architectural designs are employed {#sc-l2-3-13-2-d}

We do it together. Determine if identified architectural designs that promote effective information security are employed.

The organization applies the identified designs when it builds or changes systems, and checks that they were used.

Unmanned’s asset inventory and public exposure scan show whether the environment still matches the intended design.

##### SC.L2-3.13.2[e] Identified software development techniques are employed {#sc-l2-3-13-2-e}

Yours. Determine if identified software development techniques that promote effective information security are employed.



##### SC.L2-3.13.2[f] Identified systems engineering principles are employed {#sc-l2-3-13-2-f}

We do it together. Determine if identified systems engineering principles that promote effective information security are employed.

The organization applies the identified principles when it designs and changes systems, and reviews the result.

Unmanned records its own actions in its audit history, which supports review.

#### SC.L2-3.13.3 Role separation {#sc-l2-3-13-3}

Separate user functionality from system management functionality.

##### SC.L2-3.13.3[a] User functionality is identified {#sc-l2-3-13-3-a}

Yours. Determine if user functionality is identified.



##### SC.L2-3.13.3[b] System management functionality is identified {#sc-l2-3-13-3-b}

We do it together. Determine if system management functionality is identified.

The organization identifies the system management functions, such as administering accounts, servers and security settings, and who may use them.

Unmanned reports the administrator accounts it finds in connected services.

##### SC.L2-3.13.3[c] User functionality is separated from system management functionality {#sc-l2-3-13-3-c}

We do it together. Determine if user functionality is separated from system management functionality.

The organization separates user functions from management functions, for example with separate accounts, separate interfaces and separate networks for administration.

Unmanned flags administrator accounts that are broader than expected, and users with passwordless administrator rights.

#### SC.L2-3.13.4 Shared resource control {#sc-l2-3-13-4}

Prevent unauthorized and unintended information transfer via shared system resources.

##### SC.L2-3.13.4[a] Unauthorized and unintended information transfer via shared resources is prevented {#sc-l2-3-13-4-a}

We do it together. Determine if unauthorized and unintended information transfer via shared system resources is prevented.

The organization prevents information from leaking between users or customers through shared resources, such as shared memory, storage and files that are reused.

Unmanned keeps each customer’s data separate by account, and files it stores can be reached only by admins on the organization’s account through the Unmanned app.

#### SC.L2-3.13.5 Public-access system separation {#sc-l2-3-13-5}

Implement subnetworks for publicly accessible system components that are physically or logically separated from internal networks.

##### SC.L2-3.13.5[a] Publicly accessible system components are identified {#sc-l2-3-13-5-a}

We do it together. Determine if publicly accessible system components are identified.

The organization identifies the components that are reachable from the public internet, such as its website and public services.

Unmanned scans public exposures every 24 hours across the domains it learns about from connected services, and lists what it finds.

##### SC.L2-3.13.5[b] Subnetworks for public components are separated from internal networks {#sc-l2-3-13-5-b}

Yours. Determine if subnetworks for publicly accessible system components are physically or logically separated from internal networks.



#### SC.L2-3.13.6 Network communication by exception {#sc-l2-3-13-6}

Deny network communications traffic by default and allow network communications traffic by exception (i.e., deny all, permit by exception).

##### SC.L2-3.13.6[a] Network communications traffic is denied by default {#sc-l2-3-13-6-a}

We do it together. Determine if network communications traffic is denied by default.

The organization denies network traffic by default on its firewalls and network devices.

Unmanned does not manage the organization’s firewalls. It turns on the host firewall on Macs that run a sensor.

##### SC.L2-3.13.6[b] Network communications traffic is allowed by exception {#sc-l2-3-13-6-b}

We do it together. Determine if network communications traffic is allowed by exception.

The organization allows only the traffic that has been approved and documented, and reviews the exceptions at least once every twelve (12) months.

Unmanned’s public exposure scan every 24 hours shows what is reachable, which helps the organization check that only approved services are open.

#### SC.L2-3.13.7 Split tunneling {#sc-l2-3-13-7}

Prevent remote devices from simultaneously establishing non-remote connections with organizational systems and communicating via some other connection to resources in external networks (i.e., split tunneling).

##### SC.L2-3.13.7[a] Remote devices are prevented from split tunneling {#sc-l2-3-13-7-a}

Yours. Determine if remote devices are prevented from simultaneously establishing non-remote connections with the system and communicating via some other connection to resources in external networks (i.e., split tunneling).



#### SC.L2-3.13.8 Data in transit {#sc-l2-3-13-8}

Implement cryptographic mechanisms to prevent unauthorized disclosure of CUI during transmission unless otherwise protected by alternative physical safeguards.

##### SC.L2-3.13.8[a] Cryptographic mechanisms to prevent disclosure of CUI are identified {#sc-l2-3-13-8-a}

We do it together. Determine if cryptographic mechanisms intended to prevent unauthorized disclosure of CUI are identified.

The organization identifies the cryptographic mechanisms that prevent disclosure of CUI in transit, such as TLS for web traffic and encrypted tunnels, and the versions it allows.

Unmanned encrypts data in transit with TLS 1.2, including when it pulls data from the organization’s systems.

##### SC.L2-3.13.8[b] Alternative physical safeguards to prevent disclosure of CUI are identified {#sc-l2-3-13-8-b}

Yours. Determine if alternative physical safeguards intended to prevent unauthorized disclosure of CUI are identified.



##### SC.L2-3.13.8[c] Cryptographic mechanisms or physical safeguards are implemented to prevent disclosure of CUI in transit {#sc-l2-3-13-8-c}

We do it together. Determine if either cryptographic mechanisms or alternative physical safeguards are implemented to prevent unauthorized disclosure of CUI during transmission.

The organization uses encryption or the identified physical safeguards for CUI whenever it is transmitted.

Unmanned encrypts data in transit. The organization is responsible for the paths it controls.

#### SC.L2-3.13.9 Connections termination {#sc-l2-3-13-9}

Terminate network connections associated with communications sessions at the end of the sessions or after a defined period of inactivity.

##### SC.L2-3.13.9[a] A period of inactivity after which network connections end is defined {#sc-l2-3-13-9-a}

Yours. Determine if a period of inactivity to terminate network connections associated with communications sessions is defined.



##### SC.L2-3.13.9[b] Network connections end at the end of the session {#sc-l2-3-13-9-b}

We do it together. Determine if network connections associated with communications sessions are terminated at the end of the sessions.

The organization configures its systems to close network connections when a session ends.

Each maintenance action that Unmanned runs on a computer runs to completion and ends.

##### SC.L2-3.13.9[c] Network connections end after the defined period of inactivity {#sc-l2-3-13-9-c}

Yours. Determine if network connections associated with communications sessions are terminated after the defined period of inactivity.



#### SC.L2-3.13.10 Key management {#sc-l2-3-13-10}

Establish and manage cryptographic keys for cryptography employed in organizational systems.

##### SC.L2-3.13.10[a] Cryptographic keys are established whenever cryptography is used {#sc-l2-3-13-10-a}

We do it together. Determine if cryptographic keys are established whenever cryptography is employed.

The organization establishes cryptographic keys for every use of cryptography, using approved methods and strong key sizes, and never uses default keys.

Unmanned establishes the keys that protect the data it stores for the organization.

##### SC.L2-3.13.10[b] Cryptographic keys are managed whenever cryptography is used {#sc-l2-3-13-10-b}

We do it together. Determine if cryptographic keys are managed whenever cryptography is employed.

The organization manages keys through their life: generation, storage, rotation, backup, retirement and destruction. Access to keys is limited to the people who need it.

Unmanned manages the keys that protect the data it stores for the organization.

#### SC.L2-3.13.11 CUI encryption {#sc-l2-3-13-11}

Employ FIPS-validated cryptography when used to protect the confidentiality of CUI.

##### SC.L2-3.13.11[a] FIPS-validated cryptography is used to protect the confidentiality of CUI {#sc-l2-3-13-11-a}

We do it together. Determine if FIPS-validated cryptography is employed to protect the confidentiality of CUI.

The organization uses cryptography that is validated under the Federal Information Processing Standards program to protect CUI, and keeps the certificate numbers of the modules it relies on.

Unmanned does not hold CUI, except in the optional backup of the organization’s files. The data it holds is encrypted at rest with AES-256 and in transit with TLS 1.2.

#### SC.L2-3.13.12 Collaborative device control {#sc-l2-3-13-12}

Prohibit remote activation of collaborative computing devices and provide indication of devices in use to users present at the device.

##### SC.L2-3.13.12[a] Collaborative computing devices are identified {#sc-l2-3-13-12-a}

Yours. Determine if collaborative computing devices are identified.



##### SC.L2-3.13.12[b] Collaborative computing devices indicate when they are in use {#sc-l2-3-13-12-b}

Yours. Determine if collaborative computing devices provide indication to users of devices in use.



##### SC.L2-3.13.12[c] Remote activation of collaborative computing devices is prohibited {#sc-l2-3-13-12-c}

Yours. Determine if remote activation of collaborative computing devices is prohibited.



#### SC.L2-3.13.13 Mobile code {#sc-l2-3-13-13}

Control and monitor the use of mobile code.

##### SC.L2-3.13.13[a] The use of mobile code is controlled {#sc-l2-3-13-13-a}

We do it together. Determine if use of mobile code is controlled.

The organization controls mobile code, such as scripts, macros and browser extensions, by allowing only approved types and sources.

Unmanned checks every hour for suspicious browser notification permissions in Edge and Chrome on computers that run a sensor.

##### SC.L2-3.13.13[b] The use of mobile code is monitored {#sc-l2-3-13-13-b}

We do it together. Determine if use of mobile code is monitored.

The organization monitors the use of mobile code and investigates unexpected use.

Sensors send endpoint events every 5 minutes, which can show unexpected software or scripts, and Unmanned runs a threat scan on computers weekly.

#### SC.L2-3.13.14 Voice over internet protocol {#sc-l2-3-13-14}

Control and monitor the use of Voice over Internet Protocol (VoIP) technologies.

##### SC.L2-3.13.14[a] The use of voice over internet protocol is controlled {#sc-l2-3-13-14-a}

Yours. Determine if use of Voice over Internet Protocol (VoIP) technologies is controlled.



##### SC.L2-3.13.14[b] The use of voice over internet protocol is monitored {#sc-l2-3-13-14-b}

Yours. Determine if use of Voice over Internet Protocol (VoIP) technologies is monitored.



#### SC.L2-3.13.15 Communications authenticity {#sc-l2-3-13-15}

Protect the authenticity of communications sessions.

##### SC.L2-3.13.15[a] The authenticity of communications sessions is protected {#sc-l2-3-13-15-a}

We do it together. Determine if the authenticity of communications sessions is protected.

The organization protects the authenticity of sessions so that each side knows it is talking to the right party, using certificates and mutual checks, and rejects sessions that fail.

Unmanned uses encrypted connections with the services it connects to, and each sensor identifies itself with its own token.

#### SC.L2-3.13.16 Data at rest {#sc-l2-3-13-16}

Protect the confidentiality of CUI at rest.

##### SC.L2-3.13.16[a] The confidentiality of CUI at rest is protected {#sc-l2-3-13-16-a}

We do it together. Determine if the confidentiality of CUI at rest is protected.

The organization protects CUI at rest with encryption and access controls, on servers, cloud storage, laptops and backups.

Unmanned encrypts the data it stores at rest with AES-256, and its optional backups are encrypted in Amazon S3. On Macs, Unmanned reports whether disk encryption (FileVault) is on.

### System and information integrity (SI) {#cmmc-system-and-information-integrity}

How an organization finds and fixes flaws, protects against malicious code and monitors for attacks, with how Unmanned supports each step.

#### SI.L2-3.14.1 Flaw remediation {#si-l2-3-14-1}

Identify, report, and correct system flaws in a timely manner.

##### SI.L2-3.14.1[a] The time within which to identify system flaws is specified {#si-l2-3-14-1-a}

We do it together. Determine if the time within which to identify system flaws is specified.

The organization specifies how quickly it must identify system flaws: public-facing systems are checked at least every twenty-four (24) hours, and security alerts and configuration findings are collected at least every hour.

Unmanned scans public exposures every 24 hours, collects security alerts every 5 minutes and checks policy and configuration findings every hour, which meets this time.

##### SI.L2-3.14.1[b] System flaws are identified within the specified time frame {#si-l2-3-14-1-b}

We do it. Determine if system flaws are identified within the specified time frame.

The organization identifies flaws within the specified time, and treats a gap in coverage as a finding of its own.

Unmanned runs the scans and checks on the schedule above and records each finding as a signal with its date.

##### SI.L2-3.14.1[c] The time within which to report system flaws is specified {#si-l2-3-14-1-c}

We do it together. Determine if the time within which to report system flaws is specified.

The organization specifies how quickly flaws are reported to the people who own the affected systems: critical within one (1) hour and high and medium within twenty-four (24) hours.

These are Unmanned’s response times. A person in the Unmanned security operations center and AI triage signals as they arrive.

##### SI.L2-3.14.1[d] System flaws are reported within the specified time frame {#si-l2-3-14-1-d}

We do it. Determine if system flaws are reported within the specified time frame.

The organization reports flaws to system owners within the specified time and records when it did.

Unmanned gives each signal a due time and sends notices to the organization’s configured channel, such as Slack, Microsoft Teams or Jira.

##### SI.L2-3.14.1[e] The time within which to correct system flaws is specified {#si-l2-3-14-1-e}

We do it together. Determine if the time within which to correct system flaws is specified.

The organization specifies that every flaw is resolved within thirty (30) days: remediated, accepted as a risk by its leadership or closed because it no longer applies.

This is Unmanned’s rule. Every finding is resolved within 30 days in one of those ways.

##### SI.L2-3.14.1[f] System flaws are corrected within the specified time frame {#si-l2-3-14-1-f}

We do it together. Determine if system flaws are corrected within the specified time frame.

The organization corrects flaws within the specified time, and escalates any that will miss it so that a risk decision is made.

Sensors patch workstations and servers, and Unmanned’s monthly report lists what is resolved, accepted and still outstanding.

#### SI.L2-3.14.2 Malicious code protection {#si-l2-3-14-2}

Provide protection from malicious code at designated locations within organizational systems.

##### SI.L2-3.14.2[a] Designated locations for malicious code protection are identified {#si-l2-3-14-2-a}

We do it together. Determine if designated locations for malicious code protection are identified.

The organization identifies where malicious code protection is needed: endpoints, servers, email, web gateways and cloud storage.

Unmanned covers computers that run a sensor, which include workstations and servers, and collects alerts from connected security services.

##### SI.L2-3.14.2[b] Protection from malicious code is provided at designated locations {#si-l2-3-14-2-b}

We do it together. Determine if protection from malicious code at designated locations is provided.

The organization provides malicious code protection at the designated locations, and does not allow it to be turned off without approval.

Unmanned enforces a security baseline on computers that run a sensor once a month, which relies on the operating system’s built-in protection and removes conflicting third-party antivirus, and it runs a threat scan weekly.

#### SI.L2-3.14.3 Security alerts and advisories {#si-l2-3-14-3}

Monitor system security alerts and advisories and take action in response.

##### SI.L2-3.14.3[a] Response actions to security alerts and advisories are identified {#si-l2-3-14-3-a}

We do it together. Determine if response actions to system security alerts and advisories are identified.

The organization identifies what it does when a security alert or advisory arrives: who reviews it, how it is assessed and what actions may follow, such as patching, blocking or monitoring.

Unmanned’s response is to triage each signal, investigate where needed and recommend actions for the organization to review.

##### SI.L2-3.14.3[b] Security alerts and advisories are monitored {#si-l2-3-14-3-b}

We do it. Determine if system security alerts and advisories are monitored.

The organization monitors security alerts and advisories from its vendors and from government and industry sources, and assigns someone to review them.

Unmanned collects security alerts from connected services every 5 minutes, and its security operations center works them around the clock.

##### SI.L2-3.14.3[c] Actions in response to security alerts and advisories are taken {#si-l2-3-14-3-c}

We do it together. Determine if actions in response to system security alerts and advisories are taken.

The organization takes the identified actions and records them, and checks that they worked.

Unmanned records each step on the signal and in the audit history, and the response times are 1 hour for critical items and 24 hours for high and medium.

#### SI.L2-3.14.4 Update malicious code protection {#si-l2-3-14-4}

Update malicious code protection mechanisms when new releases are available.

##### SI.L2-3.14.4[a] Malicious code protection mechanisms are updated when new releases are available {#si-l2-3-14-4-a}

We do it together. Determine if malicious code protection mechanisms are updated when new releases are available.

The organization keeps malicious code protection current. Updates and definitions install automatically, and systems that fall behind are corrected.

Unmanned applies operating system and third-party updates through sensors weekly on computers, and the built-in protection that the operating system provides updates with it.

#### SI.L2-3.14.5 System and file scanning {#si-l2-3-14-5}

Perform periodic scans of organizational systems and real-time scans of files from external sources as files are downloaded, opened, or executed.

##### SI.L2-3.14.5[a] The frequency for malicious code scans is defined {#si-l2-3-14-5-a}

We do it together. Determine if the frequency for malicious code scans is defined.

The organization defines how often it scans systems for malicious code: a full scan at least once every week, and files scanned continuously as they are opened, downloaded or run.

Unmanned runs a threat scan on computers that run a sensor weekly.

##### SI.L2-3.14.5[b] Malicious code scans are performed with the defined frequency {#si-l2-3-14-5-b}

We do it together. Determine if malicious code scans are performed with the defined frequency.

The organization runs the scans on the defined schedule and acts on what they find.

The weekly scan is run by Unmanned through the sensor, and what it finds is raised as a signal that a person reviews.

##### SI.L2-3.14.5[c] Real-time scans of files from external sources are performed {#si-l2-3-14-5-c}

We do it together. Determine if real-time malicious code scans of files from external sources as files are downloaded, opened, or executed are performed.

The organization scans files from external sources in real time as they are downloaded, opened or run.

On computers, this is provided by the operating system’s built-in protection, which Unmanned keeps turned on through its monthly baseline.

#### SI.L2-3.14.6 Monitor communications for attacks {#si-l2-3-14-6}

Monitor organizational systems, including inbound and outbound communications traffic, to detect attacks and indicators of potential attacks.

##### SI.L2-3.14.6[a] The system is monitored to detect attacks and indicators of potential attacks {#si-l2-3-14-6-a}

We do it. Determine if the system is monitored to detect attacks and indicators of potential attacks.

The organization monitors its systems to detect attacks and signs of them, through logs, alerts and the review of unusual activity.

Unmanned monitors continuously. It collects alerts every 5 minutes, event logs every 10 minutes and endpoint events every 5 minutes, reviews the last 15 minutes of activity every 15 minutes for clear signs of a breach and scans public exposures every 24 hours.

##### SI.L2-3.14.6[b] Inbound communications traffic is monitored {#si-l2-3-14-6-b}

We do it together. Determine if inbound communications traffic is monitored to detect attacks and indicators of potential attacks.

The organization monitors inbound traffic for signs of attack, using firewall and intrusion detection logs.

Unmanned collects events from Cloudflare, AWS and other connected services. It does not capture network traffic itself.

##### SI.L2-3.14.6[c] Outbound communications traffic is monitored {#si-l2-3-14-6-c}

We do it together. Determine if outbound communications traffic is monitored to detect attacks and indicators of potential attacks.

The organization monitors outbound traffic for signs of attack, such as unusual destinations and data leaving.

Unmanned collects events from connected services and does not capture network traffic itself.

#### SI.L2-3.14.7 Identify unauthorized use {#si-l2-3-14-7}

Identify unauthorized use of organizational systems.

##### SI.L2-3.14.7[a] Authorized use of the system is defined {#si-l2-3-14-7-a}

We do it together. Determine if authorized use of the system is defined.

The organization defines what counts as authorized use of its systems, in an acceptable use policy that every user acknowledges.

Unmanned flags settings that weaken authorized use, such as accounts without multifactor authentication and accounts that are no longer used.

##### SI.L2-3.14.7[b] Unauthorized use of the system is identified {#si-l2-3-14-7-b}

We do it together. Determine if unauthorized use of the system is identified.

The organization identifies unauthorized use by reviewing activity against authorized use, and investigates anything that does not fit.

Unmanned’s automated review of the last 15 minutes of activity looks for clear signs of a breach, and its security operations center investigates signals around the clock.

### CMMC Level 2: All 320 objectives, and who does what {#cmmc-level-2}

Level 2 uses the same 110 requirements as NIST SP 800-171 (Revision 2), the government’s standard for protecting sensitive information. If you follow that one, this list works for you too.

- We do it: 20. Covered by our service.
- We do it together: 210. We supply data or flag a problem, and you act on it.
- Yours: 90. Decisions and work on your side, such as who gets access and who can enter your offices.

This list goes alongside your own plan and policies. In the wording, “the organization” is you.

### Working toward something else {#cmmc-others}

SOC 2, HIPAA and CJIS ask for much of the same work: monitoring, access control and incident response. Tell us which one you need, and we’ll show you where we can help.

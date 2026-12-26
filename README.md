# shashankdhiman.in

My portfolio: case studies of systems I built that run in production, with interactive demos, plus a 3D world you can walk through.

**Live:** [shashankdhiman.in](https://shashankdhiman.in) · [3D world](https://shashankdhiman.in/world/index.html) · [proctoring demo](https://proctoring.shashankdhiman.in)

## Start here

| Case study | What it covers |
| --- | --- |
| [Online exam proctoring](https://shashankdhiman.in/work/proctoring-system) | Why the first design failed at 5 students, and the redesign that handles 200+ on one server |
| [Three AI features, one gateway](https://shashankdhiman.in/work/ai-features) | Fallback models, retries, token limits and schema checks in one place |
| [Chat for a learning platform](https://shashankdhiman.in/work/messaging-system) | Socket.IO rooms, Redis presence and keyset pagination |
| [TrackLane](https://shashankdhiman.in/work/tracklane) | A work record for developers, [live as an early version](https://tracklane.shashankdhiman.in) ([repo](https://github.com/dhimanshashank/TrackLane)) |

## Built with

- **Site:** Next.js 16, React 19, TypeScript, Tailwind CSS 4, Framer Motion
- **3D world:** three.js, served as a static page
- **Contact form:** a Next.js route handler that sends through Resend

## Where things are

```
src/app          pages and route handlers
src/components   interface, diagrams and interactive demos
src/lib          content: projects, numbers, career, contact details
public/world     the 3D world
apps/proctoring  the in-browser proctoring demo (its own Next.js app)
scripts          3D model compression
```

## Run it

```bash
npm install
npm run dev
```

Then open [localhost:3001](http://localhost:3001). The contact form needs `RESEND_API_KEY` in `.env.local`; everything else runs without it.

## Contact

Shashank Dhiman, Gurugram, Haryana, India · [contact@shashankdhiman.in](mailto:contact@shashankdhiman.in) · [LinkedIn](https://www.linkedin.com/in/shashankdhiman-in/)

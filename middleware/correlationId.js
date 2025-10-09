import { v4 as uuidv4 } from "uuid";

// add unique id to each request for tracking
const correlationId = (req, res, next) => {
  // check if id already exists in header
  req.correlationId = req.headers["x-correlation-id"] || uuidv4();
  
  // add id to response header too
  res.setHeader("x-correlation-id", req.correlationId);
  
  next();
};

export default correlationId;
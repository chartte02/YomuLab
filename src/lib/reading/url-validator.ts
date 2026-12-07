import { isIP } from "node:net";
import { lookup } from "node:dns/promises";

type ResolvedAddress = { address: string; family: 4 | 6 };
type HostResolver = (hostname: string) => Promise<ResolvedAddress[]>;

const resolveHost: HostResolver = async (hostname) => {
  const addresses = await lookup(hostname, { all: true, verbatim: true });
  return addresses.map((item) => ({ address: item.address, family: item.family as 4 | 6 }));
};

function isPrivateIpv4(address: string) {
  const octets = address.split(".").map(Number);
  if (octets.length !== 4 || octets.some((octet) => !Number.isInteger(octet) || octet < 0 || octet > 255)) {
    return false;
  }
  const [first, second] = octets;
  return first === 0
    || first === 10
    || first === 100 && second >= 64 && second <= 127
    || first === 127
    || first === 169 && second === 254
    || first === 172 && second >= 16 && second <= 31
    || first === 192 && second === 168
    || first === 198 && (second === 18 || second === 19)
    || first === 224
    || first === 255;
}

function isPrivateIpv6(address: string) {
  const normalized = address.toLowerCase();
  return normalized === "::"
    || normalized === "::1"
    || normalized.startsWith("fc")
    || normalized.startsWith("fd")
    || normalized.startsWith("fe8")
    || normalized.startsWith("fe9")
    || normalized.startsWith("fea")
    || normalized.startsWith("feb")
    || normalized.startsWith("ff");
}

function isLoopbackAddress(address: string) {
  return address === "127.0.0.1" || address === "::1";
}

function isPrivateAddress(address: string) {
  const family = isIP(address);
  if (family === 4) return isPrivateIpv4(address);
  if (family === 6) return isPrivateIpv6(address);
  return false;
}

export async function validateReadingUrl(
  value: string,
  resolver: HostResolver = resolveHost,
) {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new Error("网址格式不正确");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("只支持 HTTP 或 HTTPS 网址");
  }

  const hostname = url.hostname.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!hostname || hostname === "localhost" || hostname.endsWith(".localhost")) {
    throw new Error("不允许访问本机地址");
  }

  if (isLoopbackAddress(hostname)) {
    throw new Error("不允许访问本机地址");
  }
  if (isPrivateAddress(hostname)) {
    throw new Error("不允许访问内网地址");
  }

  let addresses: ResolvedAddress[];
  try {
    addresses = await resolver(hostname);
  } catch {
    throw new Error("无法解析目标网站地址");
  }
  if (!addresses.length || addresses.some((item) => isLoopbackAddress(item.address))) {
    throw new Error("不允许访问本机地址");
  }
  if (addresses.some((item) => isPrivateAddress(item.address))) {
    throw new Error("不允许访问内网地址");
  }

  return url;
}

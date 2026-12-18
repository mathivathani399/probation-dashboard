import { OAuth2Client } from 'google-auth-library';

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const verifyGoogleToken = async (token: string) => {
  try {
    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    
    const payload = ticket.getPayload();
    
    if (!payload) {
      throw new Error('Invalid token payload');
    }
    
    // Verify email domain
    const allowedDomain = process.env.ALLOWED_EMAIL_DOMAIN || 'mobisy.com';
    const emailDomain = payload.email?.split('@')[1];
    
    if (emailDomain !== allowedDomain) {
      throw new Error(`Only ${allowedDomain} emails are allowed`);
    }
    
    return {
      email: payload.email,
      name: payload.name,
      picture: payload.picture,
      googleId: payload.sub,
    };
  } catch (error) {
    throw new Error('Invalid Google token');
  }
};

export default client;

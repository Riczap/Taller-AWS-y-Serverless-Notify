import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';
import { dynamo } from '../lib/dynamo';
import { ok, badRequest, internalServerError } from '../lib/response';

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        console.log("Evento sendPromo recibido:", event);

        if (!event.body) {
            return badRequest("El cuerpo (body) es requerido");
        }

        let body;
        try {
            body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
        } catch (e) {
            return badRequest("El cuerpo (body) debe ser un JSON valido");
        }

        const { title, message, discountCode, targetUserId } = body;

        if (!title || !message || !discountCode || !targetUserId) {
            return badRequest("Los campos title, message, discountCode y targetUserId son requeridos");
        }

        const tableName = process.env.NOTIFICATIONS_TABLE || 'taller-notifications-local-history';
        const notificationId = uuidv4();
        const fullMessage = `[PROMO - ${title}] ${message}. Usa el código: ${discountCode}`;

        const notification = {
            notificationId,
            userId: targetUserId,
            type: 'PROMOTION',
            message: fullMessage,
            discountCode,
            createdAt: new Date().toISOString()
        };

        await dynamo.send(new PutCommand({
            TableName: tableName,
            Item: notification
        }));

        console.log(`[PROMO ENVIADA] Para el usuario ${targetUserId}: ${fullMessage}`);

        return ok({
            success: true,
            message: "Promoción enviada y registrada con éxito",
            notification
        });

    } catch (error: any) {
        console.error("Error en sendPromo:", error);
        return internalServerError(error.message || "Error interno al enviar la promoción");
    }
};

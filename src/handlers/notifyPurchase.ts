import { APIGatewayProxyEvent, APIGatewayProxyResult } from 'aws-lambda';
import { PutCommand } from '@aws-sdk/lib-dynamodb';
import { v4 as uuidv4 } from 'uuid';
import { dynamo } from '../lib/dynamo';
import { ok, badRequest, internalServerError } from '../lib/response';

export const handler = async (event: APIGatewayProxyEvent): Promise<APIGatewayProxyResult> => {
    try {
        console.log("Evento notifyPurchase recibido:", event);

        if (!event.body) {
            return badRequest("El cuerpo (body) es requerido");
        }

        let body;
        try {
            body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
        } catch (e) {
            return badRequest("El cuerpo (body) debe ser un JSON valido");
        }

        const { userId, orderId, total } = body;

        if (!userId || !orderId || total === undefined) {
            return badRequest("Los campos userId, orderId y total son requeridos");
        }

        const tableName = process.env.NOTIFICATIONS_TABLE || 'taller-notifications-local-history';
        const notificationId = uuidv4();
        const message = `¡Gracias por tu compra! Tu orden ${orderId} por un total de $${total} ha sido procesada con éxito.`;

        const notification = {
            notificationId,
            userId,
            orderId,
            type: 'PURCHASE',
            message,
            createdAt: new Date().toISOString()
        };

        await dynamo.send(new PutCommand({
            TableName: tableName,
            Item: notification
        }));

        console.log(`[NOTIFICACIÓN ENVIADA] Para el usuario ${userId}: ${message}`);

        return ok({
            success: true,
            message: "Notificación de compra enviada y registrada con éxito",
            notification
        });

    } catch (error: any) {
        console.error("Error en notifyPurchase:", error);
        return internalServerError(error.message || "Error interno al enviar la notificación de compra");
    }
};
